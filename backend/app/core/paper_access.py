"""Verify the delegated account with the primary service on every operation."""

from urllib.parse import urlsplit

import httpx
from fastapi import HTTPException

from app.core.config import settings


def grant_secret() -> str:
    secret = settings.PAPER_GRANT_SECRET
    value = secret.get_secret_value() if secret else ""
    if (len(value) < 32 or not value.isascii() or not value.isprintable()
            or value.strip() != value or value == settings.SECRET_KEY):
        raise HTTPException(503, "Membership verification unavailable.")
    return value


def check_grant(owner: str) -> None:
    origin = settings.PAPER_GRANT_ORIGIN or ""
    unavailable = HTTPException(503, "Membership verification unavailable.")
    try:
        url = urlsplit(origin)
        local = (settings.ENVIRONMENT != "production" and url.scheme == "http"
                 and url.hostname in {"localhost", "127.0.0.1", "::1"})
        if (not url.hostname or url.username is not None or url.password is not None
                or url.path or url.query or url.fragment or (url.scheme != "https" and not local)):
            raise unavailable
        # Never inherit ambient proxy credentials or proxy plaintext test traffic.
        proxy = settings.PAPER_GRANT_PROXY
        if proxy is not None:
            endpoint = urlsplit(proxy)
            if (url.scheme != "https" or endpoint.scheme not in {"http", "https"}
                    or not endpoint.hostname or not endpoint.port or endpoint.username is not None
                    or endpoint.path not in ("", "/") or endpoint.query or endpoint.fragment
                    or any(c.isspace() for c in proxy)):
                raise unavailable
        response = httpx.post(
            origin + "/api/v1/auth/internal/paper-access",
            headers={"Authorization": "Bearer " + grant_secret(), "Cache-Control": "no-store"},
            json={"owner_id": owner}, timeout=3.0, follow_redirects=False, trust_env=False, proxy=proxy,
        )
        if response.status_code == 403:
            raise HTTPException(403, "Individual access required.")
        if response.status_code != 200:
            raise unavailable
        decision = response.json()
        if (not isinstance(decision, dict) or decision.get("owner_id") != owner
                or decision.get("active") is not True):
            raise unavailable
    except (httpx.HTTPError, httpx.InvalidURL, ValueError):
        raise unavailable from None
