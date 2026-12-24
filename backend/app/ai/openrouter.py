"""Minimal OpenRouter client for the research API.

Uses OpenRouter's OpenAI-compatible Chat Completions endpoint. Only safe,
bounded metadata is returned to callers; credentials and raw upstream
responses are never logged or echoed.
"""

from __future__ import annotations

from collections import deque
from threading import Lock
from dataclasses import dataclass, field
import time
from typing import Any, Callable, Mapping, Sequence

import httpx

from app.core.config import settings

PROVIDER = "openrouter"
RETRYABLE_STATUS = {429, 500, 502, 503, 504}
SAFE_USAGE_KEYS = ("prompt_tokens", "completion_tokens", "total_tokens", "cost")
MAX_RESPONSE_BYTES = 2_000_000


@dataclass(frozen=True)
class Completion:
    content: str
    model: str
    usage: dict[str, int | float] = field(default_factory=dict)


class AIProviderError(Exception):
    """A safe, client-facing failure from the configured AI provider."""

    def __init__(self, status_code: int, detail: str):
        super().__init__(detail)
        self.status_code = status_code
        self.detail = detail


class AttemptLimit:
    """Bound billable attempts in a rolling minute on this worker."""

    def __init__(self, per_user=10, total=120):
        self.per_user = per_user
        self.total = total
        self.attempts: deque[tuple[float, str]] = deque()
        self.lock = Lock()

    def reserve(self, subject: str) -> None:
        with self.lock:
            now = time.monotonic()
            while self.attempts and self.attempts[0][0] <= now - 60:
                self.attempts.popleft()
            if len(self.attempts) >= self.total or sum(
                owner == subject for _, owner in self.attempts
            ) >= self.per_user:
                raise AIProviderError(429, "AI request limit reached. Try again later.")
            self.attempts.append((now, subject))


_attempt_limit = AttemptLimit()


def _safe_usage(value: Any) -> dict[str, int | float]:
    if not isinstance(value, Mapping):
        return {}
    usage: dict[str, int | float] = {}
    for key in SAFE_USAGE_KEYS:
        item = value.get(key)
        if isinstance(item, bool):
            continue
        if key == "cost":
            if isinstance(item, (int, float)) and item >= 0 and item == item and item != float("inf"):
                usage[key] = float(item)
        elif isinstance(item, int) and item >= 0:
            usage[key] = item
    return usage


def _retry_delay(attempt: int, response: httpx.Response | None) -> float:
    if response is not None:
        header = response.headers.get("Retry-After")
        if header:
            try:
                seconds = float(header)
            except ValueError:
                seconds = None
            if seconds is not None and seconds >= 0:
                return min(seconds, 5.0)
    return min(0.5 * (2 ** attempt), 4.0)


class OpenRouterClient:
    def __init__(
        self,
        *,
        api_key: str,
        base_url: str,
        model: str,
        timeout: float = 30.0,
        max_tokens: int = 1024,
        max_retries: int = 1,
        max_input_chars: int = 60000,
        site_url: str | None = None,
        app_title: str = "Trade Research API",
        transport: httpx.BaseTransport | None = None,
        sleep: Callable[[float], None] = time.sleep,
    ):
        if not api_key.strip():
            raise ValueError("api_key is required")
        self._api_key = api_key.strip()
        self._base_url = base_url.rstrip("/")
        self._model = model
        self._max_tokens = max_tokens
        self._max_retries = max_retries
        self._max_input_chars = max_input_chars
        self._site_url = site_url
        self._app_title = app_title
        self._sleep = sleep
        self._client = httpx.Client(timeout=timeout, transport=transport)

    @property
    def url(self) -> str:
        return f"{self._base_url}/chat/completions"

    def close(self) -> None:
        self._client.close()

    def __enter__(self) -> "OpenRouterClient":
        return self

    def __exit__(self, *_exc) -> None:
        self.close()

    def _headers(self) -> dict[str, str]:
        headers = {
            "Authorization": f"Bearer {self._api_key}",
            "Content-Type": "application/json",
        }
        if self._site_url:
            headers["HTTP-Referer"] = self._site_url
        if self._app_title:
            headers["X-Title"] = self._app_title
        return headers

    @staticmethod
    def _status_error(status_code: int) -> AIProviderError:
        if status_code in (401, 403):
            return AIProviderError(502, "AI provider authentication failed.")
        if status_code == 402:
            return AIProviderError(502, "AI provider credits are exhausted.")
        if status_code == 429:
            return AIProviderError(503, "AI provider is rate limited.")
        if status_code in (400, 404, 422):
            return AIProviderError(502, "AI provider rejected the request.")
        return AIProviderError(502, "AI provider is unavailable.")

    def _parse(self, response: httpx.Response) -> Completion:
        if len(response.content) > MAX_RESPONSE_BYTES:
            raise AIProviderError(502, "AI provider returned an invalid response.")
        try:
            body = response.json()
        except ValueError:
            raise AIProviderError(502, "AI provider returned an invalid response.") from None
        if not isinstance(body, dict):
            raise AIProviderError(502, "AI provider returned an invalid response.")
        try:
            message = body["choices"][0]["message"]
            content = message["content"]
        except (KeyError, IndexError, TypeError):
            raise AIProviderError(502, "AI provider returned an invalid response.") from None
        if not isinstance(content, str) or not content.strip():
            raise AIProviderError(502, "AI provider returned an invalid response.")
        model = body.get("model")
        return Completion(
            content=content,
            model=model if isinstance(model, str) and model.strip() else self._model,
            usage=_safe_usage(body.get("usage")),
        )

    def complete(self, messages: Sequence[Mapping[str, str]], *, subject: str) -> Completion:
        cleaned: list[dict[str, str]] = []
        for message in messages:
            if not isinstance(message, Mapping):
                raise ValueError("messages must contain mappings")
            role, content = message.get("role"), message.get("content")
            if not isinstance(role, str) or not isinstance(content, str):
                raise ValueError("messages require string role and content")
            cleaned.append({"role": role, "content": content})
        if not cleaned:
            raise ValueError("messages must not be empty")
        if sum(len(item["content"]) for item in cleaned) > self._max_input_chars:
            raise AIProviderError(413, "AI request is too large.")

        payload = {
            "model": self._model,
            "messages": cleaned,
            "max_tokens": self._max_tokens,
        }
        for attempt in range(self._max_retries + 1):
            _attempt_limit.reserve(subject)
            response: httpx.Response | None = None
            try:
                response = self._client.post(self.url, headers=self._headers(), json=payload)
            except httpx.TimeoutException:
                error = AIProviderError(504, "AI provider timed out.")
            except httpx.HTTPError:
                error = AIProviderError(502, "AI provider is unavailable.")
            else:
                if response.status_code == 200:
                    return self._parse(response)
                error = self._status_error(response.status_code)
                if response.status_code not in RETRYABLE_STATUS:
                    raise error
            if attempt == self._max_retries:
                raise error
            self._sleep(_retry_delay(attempt, response))
        raise AIProviderError(502, "AI provider is unavailable.")


def _configured_client_kwargs() -> dict[str, Any]:
    if settings.AI_PROVIDER.strip().lower() != PROVIDER:
        raise AIProviderError(503, "AI provider is not configured.")
    raw_key = settings.OPENROUTER_API_KEY
    api_key = (
        raw_key.get_secret_value()
        if hasattr(raw_key, "get_secret_value")
        else str(raw_key or "")
    )
    if not api_key.strip():
        raise AIProviderError(503, "AI provider is not configured.")
    model = settings.AI_MODEL.strip()
    if not model:
        raise AIProviderError(503, "AI provider is not configured.")
    return {
        "api_key": api_key,
        "base_url": settings.OPENROUTER_BASE_URL.rstrip("/"),
        "model": model,
        "timeout": settings.OPENROUTER_TIMEOUT_SECONDS,
        "max_tokens": settings.OPENROUTER_MAX_TOKENS,
        "max_retries": settings.OPENROUTER_MAX_RETRIES,
        "max_input_chars": settings.OPENROUTER_MAX_INPUT_CHARS,
        "site_url": settings.OPENROUTER_SITE_URL,
        "app_title": settings.OPENROUTER_APP_TITLE,
    }


def complete_chat(messages: Sequence[Mapping[str, str]], *, subject: str) -> Completion:
    """Run one OpenRouter chat completion with the configured provider settings."""
    options = _configured_client_kwargs()
    with OpenRouterClient(**options) as client:
        return client.complete(messages, subject=subject)
