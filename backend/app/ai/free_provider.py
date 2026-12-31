"""Opt-in free research client. No app settings, ambient proxy or automatic retries."""
from decimal import Decimal, InvalidOperation
import json
from email.utils import parsedate_to_datetime
import time

import httpx

from app.ai.free_research import payload


class ProviderPause(Exception):
    def __init__(self, response):
        now = int(time.time())
        self.status = "credits" if response.status_code == 402 else "rate_limited"
        self.until = now + (86400 if self.status == "credits" else 60)
        retry = response.headers.get("retry-after", "")
        try:
            resume = now + int(retry) if retry.isdecimal() else int(parsedate_to_datetime(retry).timestamp())
            if resume < 2**63:
                self.until = max(self.until, resume)
        except (TypeError, ValueError, OverflowError, OSError):
            pass


def read_json(response, limit=65536, deadline=None):
    if response.headers.get("content-encoding", "identity").lower() != "identity":
        raise ValueError("Unexpected response encoding")
    raw = bytearray()
    for chunk in response.iter_bytes(chunk_size=8192):
        if deadline is not None and time.monotonic() > deadline:
            raise httpx.ReadTimeout("Research deadline reached")
        if len(raw) + len(chunk) > limit:
            raise ValueError("Oversize provider response")
        raw.extend(chunk)
    def unique(items):
        obj = dict(items)
        if len(obj) != len(items):
            raise ValueError("Duplicate provider fields")
        return obj

    def invalid_constant(_):
        raise ValueError("Non-finite JSON number")

    return json.loads(raw, object_pairs_hook=unique, parse_float=Decimal, parse_constant=invalid_constant)


class FreeProvider:
    """Pin one operator-selected free model. Only synthetic demo ticks use this client."""

    def __init__(self, model, key, *, transport=None):
        payload(model, [{"symbol": "BTCUSD", "bid": "1", "ask": "2"}])
        if not key or not key.isascii() or not key.isprintable() or any(c.isspace() for c in key):
            raise ValueError("Missing or invalid research key")
        if transport is not None and not isinstance(transport, httpx.MockTransport):
            raise ValueError("Only mock transport overrides allowed")
        self.model = model
        self._key = key
        self._transport = transport

    def client(self):
        return httpx.Client(base_url="https://openrouter.ai/api/v1/",
                            headers={"Authorization": "Bearer " + self._key,
                                     "Accept-Encoding": "identity"},
                            trust_env=False, follow_redirects=False, timeout=15,
                            transport=self._transport)

    @staticmethod
    def _get(client, path, limit, deadline):
        with client.stream("GET", path) as response:
            if response.status_code in (402, 429):
                raise ProviderPause(response)
            if response.status_code != 200:
                raise ValueError("Provider preflight unavailable")
            return read_json(response, limit, deadline)["data"]

    def verify(self, client, body, deadline):
        if body["model"] != self.model:
            raise ValueError("Unapproved model")
        budget = self._get(client, "key", 65536, deadline)["free_model_daily_requests"]
        left = budget["remaining"]
        if type(left) is not int or left <= 0:
            raise ValueError("Free budget unavailable")
        models = self._get(client, "models", 8 * 1024 * 1024, deadline)
        selected, = [m for m in models if m["id"] == self.model]
        pricing = selected["pricing"]
        if not {"prompt", "completion", "request"} <= pricing.keys():
            raise ValueError("Incomplete pricing")
        for value in pricing.values():
            try:
                if not isinstance(value, str) or not Decimal(value).is_zero():
                    raise ValueError("Unverified free pricing")
            except InvalidOperation:
                raise ValueError("Invalid pricing") from None
        context = selected["context_length"]
        if type(context) is not int or context < len(json.dumps(body).encode()) + body["max_tokens"] + 256:
            raise ValueError("Insufficient context")
        if "max_tokens" not in selected["supported_parameters"]:
            raise ValueError("Missing output bound")
