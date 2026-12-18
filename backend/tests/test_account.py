import errno
import io
import logging
import socket
import ssl
import time
import unittest
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch
from urllib.error import HTTPError, URLError

import jwt
from cryptography.hazmat.primitives.asymmetric import rsa
from fastapi.testclient import TestClient
from jwt.exceptions import PyJWKClientConnectionError
from pydantic import SecretStr
from sqlalchemy import create_engine, select, update
from sqlalchemy.orm import sessionmaker

from app.api.v1.endpoints.account import (
    CHALLENGE,
    LEGACY_SESSION,
    SESSION,
    _custom_certificate_authority_present,
    _log_auth_event,
    _jwks_failure_reason_code,
    _proxy_variables_present,
    google_keys,
)
from app.core.auth_logging import configure_auth_logging
from app.core.config import settings
from app.db.accounts import blog_entitlements, blog_submissions, challenges, metadata, sessions
from app.db.session import get_db
from app.main import app

_AUTH_LOGGER = "app.api.v1.endpoints.account"

def _make_connection_error(reason: BaseException) -> PyJWKClientConnectionError:
    """Build a PyJWKClientConnectionError mirroring the real PyJWT chain:

    PyJWKClientConnectionError <- URLError|HTTPError, as raised by the JWKS
    client when the upstream fetch fails. HTTPError passes through unchanged
    so its status code survives as the failure's cause.
    """
    inner = reason if isinstance(reason, URLError) else URLError(reason)
    try:
        raise PyJWKClientConnectionError("fetch failed") from inner
    except PyJWKClientConnectionError as outer:
        return outer

class AccountTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.key = rsa.generate_private_key(public_exponent=65537, key_size=2048)

    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        engine = create_engine("sqlite:///" + str(Path(temp.name) / "db"))
        self.addCleanup(engine.dispose)
        metadata.create_all(engine)
        self.db = sessionmaker(engine)

        def database():
            with self.db() as session:
                yield session

        origin = "https://workspace.example"
        if google_keys.jwk_set_cache is not None:
            google_keys.jwk_set_cache.put(None)
        google_keys._last_successful_fetch = None
        app.dependency_overrides[get_db] = database
        self.addCleanup(app.dependency_overrides.pop, get_db)
        for key, value in [("AUTH_FRONTEND_ORIGIN", origin), ("GOOGLE_CLIENT_ID", "web-client"), ("ENVIRONMENT", "production")]:
            patched = patch.object(settings, key, value)
            patched.start()
            self.addCleanup(patched.stop)
        jwk = jwt.algorithms.RSAAlgorithm.to_jwk(self.key.public_key(), as_dict=True)
        lookup = patch.object(google_keys, "fetch_data", return_value={"keys": [dict(jwk, kid="test", alg="RS256")]})
        lookup.start()
        self.jwks_fetch_patch = lookup
        self.addCleanup(lookup.stop)
        self.client = TestClient(app, base_url=origin, headers={"Origin": origin})
        self.addCleanup(self.client.close)

    def challenge(self):
        answer = self.client.post("/api/v1/auth/google/challenge")
        self.assertEqual(answer.status_code, 200, answer.text)
        return answer.json()["nonce"]

    def login(self, nonce, **claims):
        now = int(time.time())
        payload = dict(iss="https://accounts.google.com", sub="google-1", aud="web-client",
                       email="demo@example.test", email_verified=True, iat=now, exp=now + 120, nonce=nonce)
        token = jwt.encode(dict(payload, **claims), self.key, algorithm="RS256", headers={"kid": "test"})
        return self.client.post("/api/v1/auth/google", json={"credential": token})

    def test_blog_submission_requires_current_entitlement(self):
        path = "/api/v1/auth/blog/submissions"
        post = {"title": "Review", "body": "An original research article for editorial review."}
        self.assertEqual(self.client.post(path, json=post).status_code, 401)
        self.login(self.challenge())
        self.client.post("/api/v1/auth/onboarding", json={"display_name": "Sam", "workspace_name": "Desk"})
        self.assertEqual(self.client.post(path, json=post).status_code, 403)
        with self.db() as db:
            user = db.execute(select(sessions.c.user_id)).scalar_one()
            db.execute(blog_entitlements.insert().values(user_id=user, paid_until=int(time.time())+600))
            db.commit()
        self.assertEqual(self.client.post(path, json=post, headers={"Origin": "https://other.example"}).status_code, 403)
        self.assertEqual(self.client.post(path, json=dict(post, body=" ")).status_code, 422)
        self.assertEqual(self.client.post(path, json=post).status_code, 201)
        self.assertEqual(self.client.get(path).json()[0]["status"], "pending")
        with self.db() as db:
            self.assertEqual(db.execute(select(blog_submissions.c.user_id)).scalar_one(), user)
            post_id = db.scalar(select(blog_submissions.c.submission_id))
            public = "/api/v1/blog/" + post_id
            self.assertEqual(self.client.get(public).status_code, 404)
            self.assertEqual(self.client.get("/api/v1/blog").json()["entries"], [])
            db.execute(update(blog_submissions).values(status="published"))
            db.execute(update(blog_entitlements).values(paid_until=0))
            db.commit()
        self.assertEqual(self.client.post(path, json=post).status_code, 403)

        self.client.cookies.clear()
        self.assertEqual(self.client.get(public).json(), post)
        entry = self.client.get("/api/v1/blog").json()["entries"][0]
        self.assertEqual(set(entry), {"title", "excerpt", "submission_id"})

    def test_one_time_verified_login_and_private_onboarding(self):
        nonce = self.challenge()
        challenge_key = self.client.cookies[CHALLENGE]
        login = self.login(nonce)
        self.assertEqual(login.status_code, 200, login.text)
        self.assertIsNone(login.json()["display_name"])
        self.assertIn("HttpOnly", login.headers["set-cookie"])
        self.assertIn("Secure", login.headers["set-cookie"])
        self.assertEqual(login.headers["cache-control"], "private, no-store")
        self.client.cookies.set(CHALLENGE, challenge_key)
        self.assertEqual(self.login(nonce).status_code, 401)
        self.client.cookies.delete(CHALLENGE, domain="", path="/")
        data = {"display_name": " Sam ", "workspace_name": "Gold research"}
        created = self.client.post("/api/v1/auth/onboarding", json=data)
        self.assertEqual(created.status_code, 200, created.text)
        first_workspace = created.json()["workspaces"]
        self.assertEqual(len(first_workspace), 1)
        self.assertEqual(first_workspace[0]["role"], "owner")
        self.assertEqual(created.json()["display_name"], "Sam")
        self.assertEqual(self.client.post("/api/v1/auth/onboarding", json=data).json(), created.json())
        self.assertEqual(self.client.get("/api/v1/positions").status_code, 401)
        session = self.client.cookies[SESSION]
        self.assertEqual(self.client.post("/api/v1/auth/logout").status_code, 204)
        self.assertEqual(self.client.get("/api/v1/auth/session", headers={"Cookie": f"{SESSION}={session}"}).status_code, 401)
        self.assertEqual(self.login(self.challenge(), email="new@example.test").json()["workspaces"], first_workspace)
        self.assertEqual(self.login(self.challenge(), sub="google-2", email="new@example.test").json()["workspaces"], [])


    def test_missing_and_expired_challenges_are_rejected(self):
        nonce = self.challenge()
        token = jwt.encode(
            dict(iss="https://accounts.google.com", sub="google-1", aud="web-client",
                 email="demo@example.test", email_verified=True, iat=int(time.time()),
                 exp=int(time.time()) + 120, nonce=nonce),
            self.key, algorithm="RS256", headers={"kid": "test"},
        )
        self.client.cookies.delete(CHALLENGE)
        self.assertEqual(self.client.post("/api/v1/auth/google", json={"credential": token}).status_code, 401)
        self.assertEqual(self.client.get("/api/v1/auth/session").status_code, 401)

        nonce = self.challenge()
        token = jwt.encode(
            dict(iss="https://accounts.google.com", sub="google-1", aud="web-client",
                 email="demo@example.test", email_verified=True, iat=int(time.time()),
                 exp=int(time.time()) + 120, nonce=nonce),
            self.key, algorithm="RS256", headers={"kid": "test"},
        )
        with self.db.begin() as db:
            db.execute(update(challenges).values(expires=1))
        self.assertEqual(self.client.post("/api/v1/auth/google", json={"credential": token}).status_code, 401)
        self.assertEqual(self.client.get("/api/v1/auth/session").status_code, 401)

    def test_jwks_connection_failure_is_sanitized_503_without_session(self):
        nonce = self.challenge()
        token = jwt.encode(
            dict(iss="https://accounts.google.com", sub="google-1", aud="web-client",
                 email="demo@example.test", email_verified=True, iat=int(time.time()),
                 exp=int(time.time()) + 120, nonce=nonce),
            self.key, algorithm="RS256", headers={"kid": "test"},
        )
        with patch.object(google_keys, "get_signing_key_from_jwt",
                          side_effect=PyJWKClientConnectionError("sensitive upstream detail")):
            response = self.client.post("/api/v1/auth/google", json={"credential": token})
        self.assertEqual(response.status_code, 503)
        self.assertNotIn("sensitive upstream detail", response.text)
        self.assertEqual(self.client.get("/api/v1/auth/session").status_code, 401)

    def test_jwks_http_error_is_sanitized_503_from_real_fetch_path(self):
        nonce = self.challenge()
        now = int(time.time())
        token = jwt.encode(
            dict(iss="https://accounts.google.com", sub="google-1", aud="web-client",
                 email="demo@example.test", email_verified=True, iat=now, exp=now + 120, nonce=nonce),
            self.key, algorithm="RS256", headers={"kid": "test"},
        )
        failure = HTTPError("https://www.googleapis.com/oauth2/v3/certs", 503, "Unavailable", {}, None)
        # Bypass the per-test success fixture so PyJWT reaches its real fetch path.
        self.jwks_fetch_patch.stop()
        with patch("jwt.jwks_client.urllib.request.build_opener") as build_opener:
            build_opener.return_value.open.side_effect = failure
            response, records = self._post_credential(token)
        self.assertEqual(response.status_code, 503)
        self.assertNotIn("Unavailable", response.text)
        self.assertNoSensitiveInLogs(records, token, nonce)
        self.assertEqual(self.client.get("/api/v1/auth/session").status_code, 401)

    def test_non_json_jwks_body_is_sanitized_503(self):
        nonce = self.challenge()
        now = int(time.time())
        token = jwt.encode(
            dict(iss="https://accounts.google.com", sub="google-1", aud="web-client",
                 email="demo@example.test", email_verified=True, iat=now, exp=now + 120, nonce=nonce),
            self.key, algorithm="RS256", headers={"kid": "test"},
        )
        # Bypass the per-test success fixture so PyJWT reaches its real fetch path.
        self.jwks_fetch_patch.stop()
        with patch("jwt.jwks_client.urllib.request.build_opener") as build_opener:
            build_opener.return_value.open.return_value = io.BytesIO(b"<html>proxy error</html>")
            response, records = self._post_credential(token)
        self.assertEqual(response.status_code, 503)
        self.assertNotIn("proxy error", response.text)
        self.assertNoSensitiveInLogs(records, token, nonce)

    def test_empty_or_unusable_jwks_is_sanitized_503(self):
        nonce = self.challenge()
        now = int(time.time())
        token = jwt.encode(
            dict(iss="https://accounts.google.com", sub="google-1", aud="web-client",
                 email="demo@example.test", email_verified=True, iat=now, exp=now + 120, nonce=nonce),
            self.key, algorithm="RS256", headers={"kid": "test"},
        )
        for jwks in ({"keys": []}, {"keys": [{"kty": "RSA", "kid": "no-signing-key", "use": "enc"}]}):
            with self.subTest(jwks=jwks), patch.object(google_keys, "fetch_data", return_value=jwks):
                response, records = self._post_credential(token)
                self.assertEqual(response.status_code, 503)
                self.assertNoSensitiveInLogs(records, token, nonce)

    def test_unexpected_key_selection_error_is_not_misclassified_as_auth_failure(self):
        origin = "https://workspace.example"
        with TestClient(app, base_url=origin, headers={"Origin": origin},
                        raise_server_exceptions=False) as client:
            challenge = client.post("/api/v1/auth/google/challenge")
            self.assertEqual(challenge.status_code, 200)
            nonce = challenge.json()["nonce"]
            now = int(time.time())
            token = jwt.encode(
                dict(iss="https://accounts.google.com", sub="google-1", aud="web-client",
                     email="demo@example.test", email_verified=True, iat=now, exp=now + 120, nonce=nonce),
                self.key, algorithm="RS256", headers={"kid": "test"},
            )
            with patch.object(google_keys, "get_signing_key_from_jwt", side_effect=TypeError("programming bug")):
                response = client.post("/api/v1/auth/google", json={"credential": token})
        self.assertEqual(response.status_code, 500)
        self.assertNotIn("programming bug", response.text)

    def test_malformed_jwt_header_is_sanitized_401_during_key_selection(self):
        self.challenge()
        response, records = self._post_credential("not-a-jwt")
        self.assertEqual(response.status_code, 401)
        self.assertNotIn("not-a-jwt", response.text)
        self.assertNoSensitiveInLogs(records, "not-a-jwt")
        self.assertEqual(self.client.get("/api/v1/auth/session").status_code, 401)

    def test_unknown_jwks_key_id_is_sanitized_401_during_key_selection(self):
        nonce = self.challenge()
        now = int(time.time())
        token = jwt.encode(
            dict(iss="https://accounts.google.com", sub="google-1", aud="web-client",
                 email="demo@example.test", email_verified=True, iat=now, exp=now + 120, nonce=nonce),
            self.key, algorithm="RS256", headers={"kid": "unknown-key"},
        )
        response, records = self._post_credential(token)
        self.assertEqual(response.status_code, 401)
        self.assertNotIn(token, response.text)
        self.assertNoSensitiveInLogs(records, token, nonce)
        self.assertEqual(self.client.get("/api/v1/auth/session").status_code, 401)

    def test_rejects_unverified_tokens_and_expired_sessions(self):
        nonce = self.challenge()
        with patch.object(self, "key", rsa.generate_private_key(public_exponent=65537, key_size=2048)):
            self.assertEqual(self.login(nonce).status_code, 401)
        for claims in [{"aud": "different"}, {"iss": "wrong"}, {"exp": 1}, {"email_verified": False}]:
            with self.subTest(claims=claims):
                self.assertEqual(self.login(nonce, **claims).status_code, 401)
        self.assertEqual(self.login("different-nonce").status_code, 401)
        self.assertEqual(self.login(nonce).status_code, 200)
        with self.db.begin() as db:
            db.execute(update(sessions).values(expires=1))
        self.assertEqual(self.client.get("/api/v1/auth/session").status_code, 401)

    def test_existing_browser_session_gets_page_access_and_logout_revokes_it(self):
        self.assertEqual(self.login(self.challenge()).status_code, 200)
        key = self.client.cookies[SESSION]
        self.client.cookies.clear()
        self.client.cookies.set(LEGACY_SESSION, key, domain="workspace.example", path="/api/v1/auth")
        restored = self.client.get("/api/v1/auth/session")
        self.assertEqual(restored.json()["access_role"], "user")
        self.assertGreater(restored.json()["expires_at"], time.time())
        self.assertEqual(self.client.cookies[SESSION], key)
        self.assertNotIn(LEGACY_SESSION, self.client.cookies)
        self.assertIn("Path=/;", restored.headers["set-cookie"])
        self.assertEqual(self.client.post("/api/v1/auth/logout").status_code, 204)
        for name in (SESSION, LEGACY_SESSION):
            self.assertEqual(self.client.get("/api/v1/auth/session", headers={"Cookie": f"{name}={key}"}).status_code, 401)

    def test_concurrent_first_time_setup_creates_one_owned_workspace(self):
        self.assertEqual(self.login(self.challenge()).status_code, 200)
        headers = {"Origin": settings.AUTH_FRONTEND_ORIGIN, "Cookie": f"{SESSION}={self.client.cookies[SESSION]}"}

        def create_workspace(name):
            with TestClient(app, base_url=settings.AUTH_FRONTEND_ORIGIN, headers=headers) as tab:
                response = tab.post("/api/v1/auth/onboarding", json={"display_name": "Sam", "workspace_name": name})
                self.assertEqual(response.status_code, 200, response.text)
                return response.json()["workspaces"]

        with ThreadPoolExecutor(max_workers=2) as pool:
            first, second = pool.map(create_workspace, ["First team", "Second team"])
        self.assertEqual(len(first), 1)
        self.assertEqual(first, second)

    def test_writes_require_frontend_origin_and_unconfigured_login_is_explicit(self):
        for route in ("google/challenge", "logout"):
            self.assertEqual(self.client.post("/api/v1/auth/" + route, headers={"Origin": "https://other.example"}).status_code, 403)
        with patch.object(settings, "GOOGLE_CLIENT_ID", ""):
            self.assertEqual(self.client.post("/api/v1/auth/google/challenge").status_code, 503)

    def test_local_admin_requires_opt_in_loopback_and_development_for_login_and_session(self):
        async def loopback(scope, receive, send):
            await app({**scope, "client": ("127.0.0.1", 12345)}, receive, send)

        origin = "http://localhost:3000"
        credentials = {"username": "admin", "password": "admin"}
        with (TestClient(loopback, base_url=origin, headers={"Origin": origin}) as client,
              patch.object(settings, "AUTH_FRONTEND_ORIGIN", origin),
              patch.object(settings, "ENVIRONMENT", "development"),
              patch.object(settings, "LOCAL_TEST_ADMIN_PASSWORD", None)):
            path = "/api/v1/auth/test-admin"
            self.assertFalse(client.get("/api/v1/auth/methods").json()["test_admin"])
            self.assertEqual(client.post(path, json=credentials).status_code, 404)
            with patch.object(settings, "LOCAL_TEST_ADMIN_PASSWORD", SecretStr("admin")):
                self.assertTrue(client.get("/api/v1/auth/methods").json()["test_admin"])
                self.assertEqual(client.post(path, headers={"Origin": "https://example.com"}, json=credentials).status_code, 403)
                self.assertEqual(client.post(path, json=credentials).status_code, 200)
                self.assertEqual(client.get("/api/v1/positions").status_code, 401)
                for key, value in [("ENVIRONMENT", "production"), ("AUTH_FRONTEND_ORIGIN", "https://example.com")]:
                    with patch.object(settings, key, value):
                        self.assertFalse(client.get("/api/v1/auth/methods").json()["test_admin"])
                        self.assertEqual(client.post(path, headers={"Origin": settings.AUTH_FRONTEND_ORIGIN},
                                                    json=credentials).status_code, 404)
                        self.assertEqual(client.get("/api/v1/auth/session").status_code, 401)
            self.assertEqual(client.get("/api/v1/auth/session").status_code, 401)

    def _issue_token(self, nonce: str, **claims) -> str:
        now = int(time.time())
        payload = dict(iss="https://accounts.google.com", sub="google-1", aud="web-client",
                       email="demo@example.test", email_verified=True, iat=now, exp=now + 120, nonce=nonce)
        payload.update(claims)
        return jwt.encode(payload, self.key, algorithm="RS256", headers={"kid": "test"})

    def test_auth_diagnostics_are_formatted_to_dedicated_stream(self):
        stream = io.StringIO()
        configure_auth_logging(stream)
        self.addCleanup(configure_auth_logging)

        logger = logging.getLogger(_AUTH_LOGGER)
        self.assertEqual(logger.getEffectiveLevel(), logging.INFO)
        self.assertFalse(logger.propagate)
        _log_auth_event("0123456789abcdef", "jwks", "connection-failure",
                        37, "ECONNREFUSED")

        output = stream.getvalue()
        for field in (
            "google.auth.verify",
            "correlation_id=0123456789abcdef",
            "stage=jwks",
            "outcome=connection-failure",
            "duration_ms=37",
            "proxy_present=",
            "custom_ca_present=",
            "reason=ECONNREFUSED",
        ):
            self.assertIn(field, output)
        self.assertNotIn("credential", output)
        self.assertNotIn("nonce", output)

    def _auth_logger(self):
        return logging.getLogger(_AUTH_LOGGER)

    def assertNoSensitiveInLogs(self, records, token: str, nonce: str = ""):
        for record in records:
            text = record.getMessage()
            text += "|" + "|".join(str(value) for value in record.__dict__.values() if isinstance(value, str))
            self.assertNotIn(token, text)
            if nonce:
                self.assertNotIn(nonce, text)

    def _post_credential(self, token: str):
        logger = self._auth_logger()
        with self.assertLogs(logger, level="INFO") as captured, patch.object(logger, "propagate", False):
            response = self.client.post("/api/v1/auth/google", json={"credential": token})
        return response, captured.records

    def test_jwks_failure_reason_codes_are_whitelisted(self):
        cases = [
            (_make_connection_error(ConnectionRefusedError(errno.ECONNREFUSED, "Connection refused")), "ECONNREFUSED"),
            (_make_connection_error(socket.timeout()), "timeout"),
            (_make_connection_error(ssl.SSLError("certificate verify failed")), "ssl-certificate-verify"),
            (_make_connection_error(ssl.SSLError("hostname 'www.googleapis.com' doesn't match 'example.invalid'")),
             "ssl-hostname-mismatch"),
            (_make_connection_error(ssl.SSLError("decryption failed or bad record mac")), "ssl-other"),
            (_make_connection_error(
                HTTPError("https://www.googleapis.com/oauth2/v3/certs", 502, "Bad Gateway", {}, None)), "http-502"),
            (PyJWKClientConnectionError("no underlying cause"), "unknown"),
        ]
        for exc, expected in cases:
            with self.subTest(expected=expected):
                self.assertEqual(_jwks_failure_reason_code(exc), expected)

    def test_environment_presence_detects_empty_and_nonempty_values(self):
        names = ("HTTP_PROXY", "HTTPS_PROXY", "NO_PROXY",
                 "SSL_CERT_FILE", "REQUESTS_CA_BUNDLE", "CURL_CA_BUNDLE")
        for name in names:
            with patch.dict("os.environ", {name: ""}, clear=False):
                if name in names[:3]:
                    self.assertTrue(_proxy_variables_present())
                else:
                    self.assertTrue(_custom_certificate_authority_present())
            with patch.dict("os.environ", {name: "sensitive-value"}, clear=False):
                if name in names[:3]:
                    self.assertTrue(_proxy_variables_present())
                else:
                    self.assertTrue(_custom_certificate_authority_present())

    def test_environment_presence_is_false_when_names_are_absent(self):
        names = ("HTTP_PROXY", "HTTPS_PROXY", "NO_PROXY",
                 "SSL_CERT_FILE", "REQUESTS_CA_BUNDLE", "CURL_CA_BUNDLE")
        with patch.dict("os.environ", {}, clear=True):
            self.assertFalse(_proxy_variables_present())
            self.assertFalse(_custom_certificate_authority_present())

    def test_reason_code_mapper_bounds_os_errors_and_url_errors(self):
        cases = [
            (_make_connection_error(ConnectionRefusedError(errno.ECONNREFUSED, "private")), "ECONNREFUSED"),
            (_make_connection_error(OSError(9999, "private path /secret")), "os-error"),
            (_make_connection_error(URLError(None)), "url-error"),
            (_make_connection_error(ssl.SSLError("private certificate path")), "ssl-other"),
        ]
        for exc, expected in cases:
            with self.subTest(expected=expected):
                actual = _jwks_failure_reason_code(exc)
                self.assertEqual(actual, expected)
                self.assertNotIn("private", actual)
                self.assertNotIn("/secret", actual)

    def test_jwks_connection_failure_returns_503_with_sanitized_log(self):
        nonce = self.challenge()
        token = self._issue_token(nonce)
        exc = _make_connection_error(ConnectionRefusedError(errno.ECONNREFUSED, "Connection refused"))
        with patch.object(google_keys, "get_signing_key_from_jwt", side_effect=exc):
            response, records = self._post_credential(token)
        self.assertEqual(response.status_code, 503)
        self.assertRegex(response.headers.get("X-Request-ID", ""), r"^[0-9a-f]{16}$")
        self.assertNotIn("fetch failed", response.text)
        self.assertNotIn("sensitive upstream detail", response.text)
        jwks_records = [r for r in records if getattr(r, "stage", None) == "jwks"]
        self.assertEqual(len(jwks_records), 1)
        record = jwks_records[0]
        self.assertEqual(record.outcome, "connection-failure")
        self.assertEqual(record.reason, "ECONNREFUSED")
        self.assertGreaterEqual(record.duration_ms, 0)
        self.assertTrue(record.correlation_id)
        self.assertEqual(response.headers.get("X-Request-ID"), record.correlation_id)
        self.assertNoSensitiveInLogs(records, token, nonce)
        # A failed verification leaves no authenticated session.
        self.assertEqual(self.client.get("/api/v1/auth/session").status_code, 401)

    def test_rejected_google_credentials_return_401_with_sanitized_logs(self):
        nonce = self.challenge()
        cases = [
            (dict(aud="wrong-audience"), "InvalidAudienceError"),
            (dict(iss="https://example.com"), "InvalidIssuerError"),
            (dict(exp=1), "ExpiredSignatureError"),
        ]
        for claim_overrides, expected_reason in cases:
            with self.subTest(reason=expected_reason):
                token = self._issue_token(nonce, **claim_overrides)
                response, records = self._post_credential(token)
                self.assertEqual(response.status_code, 401)
                decode_records = [r for r in records if getattr(r, "stage", None) == "jwt-decode"]
                self.assertTrue(any(getattr(r, "reason", None) == expected_reason for r in decode_records),
                                f"expected {expected_reason}, got {[getattr(r, 'reason', None) for r in decode_records]}")
                self.assertNoSensitiveInLogs(records, token, nonce)

    def test_invalid_google_signature_returns_401_with_sanitized_log(self):
        nonce = self.challenge()
        with patch.object(self, "key", rsa.generate_private_key(public_exponent=65537, key_size=2048)):
            token = self._issue_token(nonce)
            response, records = self._post_credential(token)
        self.assertEqual(response.status_code, 401)
        decode_records = [r for r in records if getattr(r, "stage", None) == "jwt-decode"]
        self.assertTrue(any(getattr(r, "reason", None) == "InvalidSignatureError" for r in decode_records))
        self.assertNoSensitiveInLogs(records, token, nonce)

    def test_missing_nonce_claim_returns_401_with_sanitized_log(self):
        self.challenge()  # Ensure a challenge cookie exists so rejection is about the claim, not the cookie.
        now = int(time.time())
        payload = dict(iss="https://accounts.google.com", sub="google-1", aud="web-client",
                       email="demo@example.test", email_verified=True, iat=now, exp=now + 120)
        token = jwt.encode(payload, self.key, algorithm="RS256", headers={"kid": "test"})
        response, records = self._post_credential(token)
        self.assertEqual(response.status_code, 401)
        decode_records = [r for r in records if getattr(r, "stage", None) == "jwt-decode"]
        self.assertTrue(any(getattr(r, "reason", None) == "MissingRequiredClaimError" for r in decode_records))
        self.assertNoSensitiveInLogs(records, token)

    def test_missing_challenge_cookie_returns_401_with_sanitized_log(self):
        nonce = self.challenge()
        token = self._issue_token(nonce)
        self.client.cookies.delete(CHALLENGE)
        response, records = self._post_credential(token)
        self.assertEqual(response.status_code, 401)
        self.assertRegex(response.headers.get("X-Request-ID", ""), r"^[0-9a-f]{16}$")
        challenge_records = [r for r in records if getattr(r, "stage", None) == "challenge"]
        self.assertTrue(any(getattr(r, "outcome", None) == "missing-cookie" for r in challenge_records))
        self.assertNoSensitiveInLogs(records, token, nonce)

    def test_unconsumed_challenge_returns_401_with_sanitized_log(self):
        nonce = self.challenge()
        token = self._issue_token("different-nonce")
        response, records = self._post_credential(token)
        self.assertEqual(response.status_code, 401)
        challenge_records = [r for r in records if getattr(r, "stage", None) == "challenge"]
        self.assertTrue(any(getattr(r, "outcome", None) == "not-consumed" for r in challenge_records))
        self.assertNoSensitiveInLogs(records, token, "different-nonce")

    def test_successful_google_login_emits_created_session_without_secrets(self):
        nonce = self.challenge()
        token = self._issue_token(nonce)
        response, records = self._post_credential(token)
        self.assertEqual(response.status_code, 200, response.text)
        self.assertRegex(response.headers.get("X-Request-ID", ""), r"^[0-9a-f]{16}$")
        session_records = [r for r in records if getattr(r, "stage", None) == "session"]
        self.assertEqual(len(session_records), 1)
        self.assertEqual(session_records[0].outcome, "created")
        self.assertTrue(session_records[0].correlation_id)
        self.assertNoSensitiveInLogs(records, token, nonce)
        # The newly created session is immediately addressable.
        session = self.client.get("/api/v1/auth/session")
        self.assertEqual(session.status_code, 200)
