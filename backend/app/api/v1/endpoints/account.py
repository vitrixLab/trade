"""Google sign-in and first-time workspace setup, served through the frontend origin."""

import errno
import hashlib
import json
import logging
import os
import secrets
import ssl
import time
from socket import timeout as SocketTimeout
from typing import Annotated
from urllib.error import HTTPError, URLError
from urllib.parse import urlsplit
from uuid import uuid4

import jwt
from fastapi import APIRouter, Depends, HTTPException, Request, Response
from jwt.exceptions import DecodeError, PyJWKClientConnectionError, PyJWKClientError, PyJWKSetError, PyJWTError
from pydantic import BaseModel, SecretStr, StringConstraints
from sqlalchemy import delete, insert, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.accounts import blog_entitlements, blog_submissions, challenges, members, sessions, users, workspaces
from app.db.session import get_db

logger = logging.getLogger(__name__)

# Environment variables whose presence (never their values) is logged as
# diagnostic context for JWKS retrieval failures.
_PROXY_ENVIRONMENT_VARIABLES = ("HTTP_PROXY", "HTTPS_PROXY", "NO_PROXY")
_CERTIFICATE_AUTHORITY_ENVIRONMENT_VARIABLES = ("SSL_CERT_FILE", "REQUESTS_CA_BUNDLE", "CURL_CA_BUNDLE")


def _correlation_id() -> str:
    return uuid4().hex[:16]


def _elapsed_ms(start: float) -> int:
    return int((time.monotonic() - start) * 1000)


def _proxy_variables_present() -> bool:
    return any(name in os.environ for name in _PROXY_ENVIRONMENT_VARIABLES)


def _custom_certificate_authority_present() -> bool:
    return any(name in os.environ for name in _CERTIFICATE_AUTHORITY_ENVIRONMENT_VARIABLES)


def _jwks_failure_reason_code(exc: BaseException) -> str:
    """Map a JWKS retrieval failure to a whitelisted, non-secret reason code.

    Returns an errno name (for example ECONNREFUSED, ETIMEDOUT, ENETUNREACH),
    ``http-<status>`` for an upstream HTTP response, ``timeout``,
    ``ssl-certificate-verify``, ``ssl-hostname-mismatch``, ``ssl-other``,
    ``url-error`` or ``unknown``. Raw exception messages, which may contain
    URLs or request details, are never returned.
    """
    current: BaseException | None = exc
    seen: set[int] = set()
    while current is not None and id(current) not in seen:
        seen.add(id(current))
        if isinstance(current, HTTPError):
            return f"http-{current.code}"
        if isinstance(current, URLError):
            reason = getattr(current, "reason", None)
            if isinstance(reason, HTTPError):
                return f"http-{reason.code}"
            if reason is None:
                return "url-error"
            if isinstance(reason, SocketTimeout):
                return "timeout"
            if isinstance(reason, ssl.SSLError):
                message = str(reason).lower()
                if "certificate verify failed" in message or (
                    "certificate" in message and "verify" in message
                ):
                    return "ssl-certificate-verify"
                if "hostname" in message or "mismatch" in message:
                    return "ssl-hostname-mismatch"
                return "ssl-other"
            if isinstance(reason, OSError):
                number = getattr(reason, "errno", None)
                name = errno.errorcode.get(number)
                if name in {"ECONNREFUSED", "ETIMEDOUT", "ENETUNREACH", "EHOSTUNREACH",
                            "ECONNRESET", "ECONNABORTED", "EPIPE"}:
                    return name
                return "os-error"
            return "url-error"
        current = getattr(current, "__cause__", None) or getattr(current, "cause", None)
    return "unknown"


def _auth_error(status_code: int, detail: str, correlation_id: str) -> HTTPException:
    """Build an auth error carrying only a safe opaque request identifier."""
    return HTTPException(status_code, detail, headers={"X-Request-ID": correlation_id})


def _log_auth_event(correlation_id: str, stage: str, outcome: str,
                    duration_ms: int = 0, reason: str | None = None) -> None:
    """Emit a sanitized Google-auth diagnostic event.

    Only the correlation id, stage, outcome, elapsed milliseconds, a
    whitelisted reason code, proxy-variable presence and custom-CA presence
    are emitted. Tokens, nonces, cookies, secrets and raw exception text are
    never logged.
    """
    logger.info(
        "google.auth.verify",
        extra={
            "correlation_id": correlation_id,
            "stage": stage,
            "outcome": outcome,
            "duration_ms": duration_ms,
            "proxy_present": _proxy_variables_present(),
            "custom_ca_present": _custom_certificate_authority_present(),
            "reason": reason,
        },
    )

class _JWKSUnavailableError(Exception):
    """The JWKS endpoint responded, but did not provide a usable key set."""


class _GoogleJWKSClient(jwt.PyJWKClient):
    """Keep upstream JWKS failures distinct from an unknown token key ID."""

    def fetch_data(self):
        try:
            return super().fetch_data()
        except PyJWKClientConnectionError:
            raise
        except (PyJWKClientError, json.JSONDecodeError) as exc:
            # PyJWT uses PyJWKClientError for a non-object response and lets
            # JSONDecodeError escape for malformed JSON. Both are upstream
            # JWKS failures, not invalid caller credentials.
            raise _JWKSUnavailableError from exc

    def get_signing_keys(self, refresh: bool = False):
        try:
            return super().get_signing_keys(refresh=refresh)
        except PyJWKClientConnectionError:
            raise
        except (PyJWKClientError, PyJWKSetError) as exc:
            # A syntactically valid but empty/unusable JWKS is also upstream
            # failure. Unknown-kid errors are raised later by get_signing_key,
            # after this method has returned a usable key list.
            raise _JWKSUnavailableError from exc


router = APIRouter(prefix="/auth")
google_keys = _GoogleJWKSClient("https://www.googleapis.com/oauth2/v3/certs", timeout=15)
SESSION = "trade_web_session"
LEGACY_SESSION = "trade_session"
CHALLENGE = "trade_google_challenge"
COOKIE_PATH = "/api/v1/auth"
CHALLENGE_SECONDS = 600
LOOPBACK_HOSTS = {"localhost", "127.0.0.1", "::1"}
# Verified Google subjects are nonempty. The empty subject belongs only to the local fixture.
TEST_ADMIN_SUBJECT = ""


class GoogleCredential(BaseModel):
    credential: Annotated[str, StringConstraints(min_length=1, max_length=16384)]


class TestAdminCredentials(BaseModel):
    username: str
    password: SecretStr


Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]


class Onboarding(BaseModel):
    display_name: Name
    workspace_name: Name


def digest(value: str) -> str:
    return hashlib.sha256(value.encode()).hexdigest()


def from_frontend(request: Request):
    if request.headers.get("origin") != settings.AUTH_FRONTEND_ORIGIN:
        raise HTTPException(403, "Open this page from the configured frontend.")


def test_admin_available(request: Request) -> bool:
    return bool(settings.ENVIRONMENT == "development" and settings.LOCAL_TEST_ADMIN_PASSWORD
                and settings.LOCAL_TEST_ADMIN_PASSWORD.get_secret_value()
                and urlsplit(settings.AUTH_FRONTEND_ORIGIN).hostname in LOOPBACK_HOSTS
                and request.url.hostname in LOOPBACK_HOSTS
                and request.client and request.client.host in LOOPBACK_HOSTS)


@router.get("/methods", openapi_extra={"x-authorization": "Public; reports configured sign-in methods"})
def login_methods(request: Request):
    return {"google": bool(settings.GOOGLE_CLIENT_ID), "test_admin": test_admin_available(request)}


def set_cookie(response: Response, name: str, value: str, seconds: int):
    response.set_cookie(name, value, max_age=seconds, path="/" if name == SESSION else COOKIE_PATH, httponly=True,
                        secure=settings.ENVIRONMENT == "production", samesite="lax")


def account_view(db: Session, user_id: str):
    user = db.execute(select(users.c.email, users.c.display_name)
                      .where(users.c.user_id == user_id)).mappings().one()
    work = db.execute(select(workspaces.c.workspace_id, workspaces.c.name, members.c.role)
                      .join(members).where(members.c.user_id == user_id, members.c.status == "active")
                      .order_by(workspaces.c.workspace_id)).mappings().all()
    return {"email": user.email, "display_name": user.display_name, "workspaces": [dict(w) for w in work]}


def active_session(request: Request, db: Session):
    key = request.cookies.get(SESSION) or request.cookies.get(LEGACY_SESSION)
    if key:
        query = select(sessions.c.user_id, sessions.c.expires).where(
            sessions.c.digest == digest(key), sessions.c.expires > int(time.time()))
        if not test_admin_available(request):
            query = query.join(users).where(users.c.google_subject != TEST_ADMIN_SUBJECT)
        row = db.execute(query).one_or_none()
        if row:
            return row
    raise HTTPException(401, "Sign in to continue.")


@router.get("/session", openapi_extra={"x-authorization": "Authenticated browser session cookie"})
def read_session(request: Request, response: Response, db: Session = Depends(get_db)):
    session = active_session(request, db)
    if LEGACY_SESSION in request.cookies and SESSION not in request.cookies:
        set_cookie(response, SESSION, request.cookies[LEGACY_SESSION], max(0, session.expires - int(time.time())))
        response.delete_cookie(LEGACY_SESSION, path=COOKIE_PATH)
    return {**account_view(db, session.user_id), "access_role": "user", "expires_at": session.expires}


def browser_session_digests(request: Request):
    return [digest(request.cookies[name]) for name in (SESSION, LEGACY_SESSION) if name in request.cookies]


@router.post("/google/challenge", dependencies=[Depends(from_frontend)], openapi_extra={"x-authorization": "Public when Google sign-in is configured; frontend Origin required"})
def challenge(request: Request, response: Response, db: Session = Depends(get_db)):
    if not settings.GOOGLE_CLIENT_ID:
        raise HTTPException(503, "Google sign-in has not been configured.")
    key, nonce = secrets.token_urlsafe(32), secrets.token_urlsafe(32)
    now = int(time.time())
    with db.begin():
        db.execute(delete(challenges).where((challenges.c.expires <= now) |
                   (challenges.c.digest == digest(request.cookies.get(CHALLENGE, "")))))
        db.execute(insert(challenges).values(digest=digest(key), nonce=nonce, expires=now + CHALLENGE_SECONDS))
    set_cookie(response, CHALLENGE, key, CHALLENGE_SECONDS)
    return {"client_id": settings.GOOGLE_CLIENT_ID, "nonce": nonce}


def verify_google(credential: str, correlation_id: str | None = None):
    if not settings.GOOGLE_CLIENT_ID:
        correlation_id = correlation_id or _correlation_id()
        _log_auth_event(correlation_id, "jwks", "not-configured")
        raise _auth_error(503, "Google sign-in has not been configured.", correlation_id)
    correlation_id = correlation_id or _correlation_id()
    # Stage 1: retrieve and select the Google signing key from the JWKS endpoint.
    jwks_start = time.monotonic()
    try:
        key = google_keys.get_signing_key_from_jwt(credential)
    except PyJWKClientConnectionError as exc:
        _log_auth_event(correlation_id, "jwks", "connection-failure",
                        _elapsed_ms(jwks_start), _jwks_failure_reason_code(exc))
        raise _auth_error(503, "Google verification is temporarily unavailable.", correlation_id) from None
    except _JWKSUnavailableError as exc:
        _log_auth_event(correlation_id, "jwks", "invalid-upstream-response",
                        _elapsed_ms(jwks_start), "jwks-invalid-response")
        raise _auth_error(503, "Google verification is temporarily unavailable.", correlation_id) from None
    except (PyJWKClientError, DecodeError) as exc:
        # These failures originate in local JWT header parsing or JWKS key
        # selection, not in an upstream connection. Treat them as invalid
        # credentials; do not catch arbitrary exceptions that could hide bugs.
        _log_auth_event(correlation_id, "jwks-key-selection", "rejected",
                        _elapsed_ms(jwks_start), type(exc).__name__)
        raise _auth_error(401, "Google could not verify this sign-in.", correlation_id) from None
    # Stage 2: verify the signature and decode the claims.
    decode_start = time.monotonic()
    try:
        claims = jwt.decode(credential, key.key, algorithms=["RS256"], audience=settings.GOOGLE_CLIENT_ID,
                            issuer=["accounts.google.com", "https://accounts.google.com"],
                            options={"require": ["exp", "iat", "sub", "email", "nonce"], "strict_aud": True})
    except PyJWTError as exc:
        _log_auth_event(correlation_id, "jwt-decode", "rejected",
                        _elapsed_ms(decode_start), type(exc).__name__)
        raise _auth_error(401, "Google could not verify this sign-in.", correlation_id) from None
    # Stage 3: enforce the application's claim policy after decoding.
    claims_start = time.monotonic()
    if (claims.get("email_verified") is not True or not isinstance(claims["email"], str)
            or not 0 < len(claims["email"]) <= 320 or not 0 < len(claims["sub"]) <= 255
            or not isinstance(claims["nonce"], str)):
        _log_auth_event(correlation_id, "claims", "rejected",
                        _elapsed_ms(claims_start), "claims-policy")
        raise _auth_error(401, "A verified Google account is required.", correlation_id)
    return claims


def resolve_identity(db: Session, subject: str, email: str):
    # Serialize repeat logins by subject. A savepoint also covers concurrent first sign-ins.
    same_subject = users.c.google_subject == subject
    user_id = db.scalar(update(users).where(same_subject).values(email=email).returning(users.c.user_id))
    if user_id is None:
        try:
            with db.begin_nested():
                user_id = str(uuid4())
                db.execute(insert(users).values(user_id=user_id, google_subject=subject, email=email))
            return user_id
        except IntegrityError:
            user_id = db.execute(select(users.c.user_id).where(same_subject)).scalar_one()
            db.execute(update(users).where(users.c.user_id == user_id).values(email=email))
    return user_id


def start_browser_session(db: Session, user_id: str, request: Request, response: Response):
    key = secrets.token_urlsafe(32)
    now = int(time.time())
    duration = settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60
    db.execute(delete(sessions).where((sessions.c.expires <= now) |
               sessions.c.digest.in_(browser_session_digests(request))))
    db.execute(insert(sessions).values(digest=digest(key), user_id=user_id, expires=now + duration))
    set_cookie(response, SESSION, key, duration)
    response.delete_cookie(LEGACY_SESSION, path=COOKIE_PATH)
    response.delete_cookie(CHALLENGE, path=COOKIE_PATH)
    return account_view(db, user_id)


@router.post("/google", dependencies=[Depends(from_frontend)], openapi_extra={"x-authorization": "Verified Google ID token plus matching one-time challenge cookie; frontend Origin required"})
def google_login(body: GoogleCredential, request: Request, response: Response, db: Session = Depends(get_db)):
    correlation_id = _correlation_id()
    response.headers["X-Request-ID"] = correlation_id
    challenge_key = request.cookies.get(CHALLENGE)
    if not challenge_key:
        _log_auth_event(correlation_id, "challenge", "missing-cookie")
        raise _auth_error(401, "Restart Google sign-in.", correlation_id)
    claims = verify_google(body.credential, correlation_id)
    now = int(time.time())
    with db.begin():
        consumed = db.execute(delete(challenges).where(challenges.c.digest == digest(challenge_key),
                              challenges.c.nonce == claims["nonce"], challenges.c.expires > now))
        if consumed.rowcount != 1:
            _log_auth_event(correlation_id, "challenge", "not-consumed")
            raise _auth_error(401, "Google sign-in expired. Try again.", correlation_id)
        user_id = resolve_identity(db, claims["sub"], claims["email"])
        view = start_browser_session(db, user_id, request, response)
    _log_auth_event(correlation_id, "session", "created")
    return view


def first_workspace(db: Session, user_id: str, display_name: str, workspace_name: str):
    # Claim first-time setup across retries and simultaneous logins.
    first = db.execute(update(users).where(users.c.user_id == user_id, users.c.display_name.is_(None))
                       .values(display_name=display_name))
    if first.rowcount == 1:
        workspace_id = str(uuid4())
        db.execute(insert(workspaces).values(workspace_id=workspace_id, name=workspace_name))
        db.execute(insert(members).values(workspace_id=workspace_id, user_id=user_id, role="owner", status="active"))


@router.post("/test-admin", dependencies=[Depends(from_frontend)], include_in_schema=False, openapi_extra={"x-authorization": "Hidden opt-in development login; configured password, loopback peer, and frontend Origin required"})
def test_admin_login(body: TestAdminCredentials, request: Request, response: Response, db: Session = Depends(get_db)):
    if not test_admin_available(request):
        raise HTTPException(404, "Sign-in method unavailable.")
    password = settings.LOCAL_TEST_ADMIN_PASSWORD.get_secret_value()
    if body.username != "admin" or not secrets.compare_digest(body.password.get_secret_value().encode(), password.encode()):
        raise HTTPException(401, "Incorrect username or password.")
    with db.begin():
        user_id = resolve_identity(db, TEST_ADMIN_SUBJECT, "admin@example.test")
        first_workspace(db, user_id, "Test Admin", "Admin test workspace")
        return start_browser_session(db, user_id, request, response)


@router.post("/onboarding", dependencies=[Depends(from_frontend)], openapi_extra={"x-authorization": "Authenticated browser session cookie; frontend Origin required"})
def onboard(body: Onboarding, request: Request, db: Session = Depends(get_db)):
    with db.begin():
        user_id = active_session(request, db).user_id
        first_workspace(db, user_id, body.display_name, body.workspace_name)
        return account_view(db, user_id)


@router.post("/logout", dependencies=[Depends(from_frontend)], status_code=204, openapi_extra={"x-authorization": "Public session-revocation endpoint; frontend Origin required"})
def logout(request: Request, response: Response, db: Session = Depends(get_db)):
    with db.begin():
        db.execute(delete(sessions).where(sessions.c.digest.in_(browser_session_digests(request))))
        db.execute(delete(challenges).where(challenges.c.digest == digest(request.cookies.get(CHALLENGE, ""))))
    response.delete_cookie(SESSION, path="/")
    for name in (LEGACY_SESSION, CHALLENGE):
        response.delete_cookie(name, path=COOKIE_PATH)


class BlogSubmission(BaseModel):
    title: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=160)]
    body: Annotated[str, StringConstraints(strip_whitespace=True, min_length=20, max_length=12000)]


def paid_author(request: Request, db: Session) -> str:
    user_id = active_session(request, db).user_id
    entitled = db.execute(
        select(blog_entitlements.c.user_id).join(users).where(
            blog_entitlements.c.user_id == user_id,
            blog_entitlements.c.paid_until > int(time.time()),
            users.c.display_name.is_not(None),
        )
    ).scalar_one_or_none()
    if not entitled:
        raise HTTPException(403, "An active publishing membership and completed profile are required.")
    return user_id


@router.get("/blog/submissions", openapi_extra={"x-authorization": "Authenticated browser session and active paid publishing entitlement"})
def my_submissions(request: Request, db: Session = Depends(get_db)):
    author = paid_author(request, db)
    posts = blog_submissions.c
    return db.execute(select(posts.title, posts.status, posts.submitted_at)
                      .where(posts.user_id == author)
                      .order_by(posts.submitted_at.desc()).limit(20)).mappings().all()


@router.post("/blog/submissions", status_code=201, dependencies=[Depends(from_frontend)], openapi_extra={"x-authorization": "Authenticated browser session and active paid publishing entitlement; frontend Origin required"})
def submit_post(body: BlogSubmission, request: Request, db: Session = Depends(get_db)):
    author = paid_author(request, db)
    db.execute(insert(blog_submissions).values(
        submission_id=str(uuid4()), user_id=author, submitted_at=int(time.time()),
        title=body.title, body=body.body, status="pending",
    ))
    db.commit()
    return {"status": "pending"}
