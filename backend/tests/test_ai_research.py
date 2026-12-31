"""OpenRouter client and AI research endpoint tests."""

from datetime import datetime, timezone
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import httpx
from jose import jwt
from fastapi.testclient import TestClient
from pydantic import ValidationError
from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker

from app.ai import openrouter
from app.ai.openrouter import AIProviderError, Completion, OpenRouterClient
from app.ai.research import EVIDENCE_DISCLAIMER, PROMPT_VERSION
from app.core.config import Settings, settings
from app.core.security import require_researcher
from app.db.research import research_records
from app.db.session import get_db
from app.main import app


def _completion(payload, model="vendor/model", usage=None):
    content = payload if isinstance(payload, str) else json.dumps(payload)
    return Completion(content=content, model=model, usage=usage or {})


class OpenRouterClientTests(unittest.TestCase):
    def setUp(self):
        limiter = patch.object(openrouter, "_attempt_limit", openrouter.AttemptLimit())
        limiter.start()
        self.addCleanup(limiter.stop)

    def test_retry_consumes_budget_before_network(self):
        calls = []

        def fail(request):
            calls.append(request)
            return httpx.Response(503)

        with patch.object(openrouter, "_attempt_limit", openrouter.AttemptLimit(per_user=1)), self._client(fail) as client:
            with self.assertRaises(AIProviderError) as error:
                client.complete([{"role": "user", "content": "hi"}], subject="a")
        self.assertEqual(error.exception.status_code, 429)
        self.assertEqual(len(calls), 1)

    def test_per_subject_and_worker_limits_expire(self):
        limit = openrouter.AttemptLimit(per_user=1, total=2)
        with patch.object(openrouter.time, "monotonic", side_effect=[0, 1, 2, 3, 60]):
            limit.reserve("a")
            with self.assertRaises(AIProviderError):
                limit.reserve("a")
            limit.reserve("b")
            with self.assertRaises(AIProviderError):
                limit.reserve("c")
            limit.reserve("a")


    def _client(self, handler, **overrides):
        self.sleeps = []
        options = dict(
            api_key="sk-or-test-key",
            base_url="https://openrouter.test/api/v1/",
            model="vendor/model",
            timeout=2.0,
            max_tokens=321,
            max_retries=1,
            max_input_chars=1000,
            site_url="https://trade.example",
            app_title="Trade Test",
            transport=httpx.MockTransport(handler),
            sleep=self.sleeps.append,
        )
        options.update(overrides)
        return OpenRouterClient(**options)

    def test_completion_sends_expected_request_and_sanitizes_usage(self):
        captured = {}

        def handler(request):
            captured["url"] = str(request.url)
            captured["headers"] = request.headers
            captured["body"] = json.loads(request.content)
            return httpx.Response(200, json={
                "model": "vendor/model-1",
                "choices": [{"message": {"content": '{"ok": true}'}}],
                "usage": {
                    "prompt_tokens": 11,
                    "completion_tokens": 7,
                    "total_tokens": 18,
                    "cost": 0.0004,
                    "secret": "do not store",
                },
            })

        with self._client(handler) as client:
            result = client.complete([{"role": "user", "content": "hello"}], subject="test")

        self.assertEqual(captured["url"], "https://openrouter.test/api/v1/chat/completions")
        self.assertEqual(captured["headers"]["authorization"], "Bearer sk-or-test-key")
        self.assertEqual(captured["headers"]["http-referer"], "https://trade.example")
        self.assertEqual(captured["headers"]["x-title"], "Trade Test")
        self.assertEqual(captured["body"], {
            "model": "vendor/model",
            "messages": [{"role": "user", "content": "hello"}],
            "max_tokens": 321,
        })
        self.assertEqual(result.content, '{"ok": true}')
        self.assertEqual(result.model, "vendor/model-1")
        self.assertEqual(result.usage, {
            "prompt_tokens": 11,
            "completion_tokens": 7,
            "total_tokens": 18,
            "cost": 0.0004,
        })

    def test_settings_validate_endpoints_and_mask_the_secret(self):
        config = Settings(
            ENVIRONMENT="production",
            SECRET_KEY="x" * 48,
            AI_PROVIDER="openrouter",
            AI_MODEL="vendor/model",
            OPENROUTER_API_KEY="sk-or-super-secret",
            OPENROUTER_SITE_URL="https://trade.example",
        )
        self.assertEqual(config.OPENROUTER_API_KEY.get_secret_value(), "sk-or-super-secret")
        self.assertNotIn("sk-or-super-secret", repr(config))
        self.assertNotIn("sk-or-super-secret", str(config))
        for bad in (
            {"OPENROUTER_BASE_URL": "http://openrouter.ai/api/v1"},
            {"OPENROUTER_BASE_URL": "https://user:pass@openrouter.ai/api/v1"},
            {"OPENROUTER_SITE_URL": "https://trade.example/path"},
            {"OPENROUTER_TIMEOUT_SECONDS": 0},
            {"OPENROUTER_MAX_RETRIES": 4},
        ):
            with self.subTest(bad=bad):
                with self.assertRaises(ValidationError):
                    Settings(**bad)

    def test_missing_configuration_fails_closed_without_network(self):
        for provider, key in (("openai", None), ("openrouter", None)):
            with self.subTest(provider=provider, key=key), \
                    patch.object(settings, "AI_PROVIDER", provider), \
                    patch.object(settings, "OPENROUTER_API_KEY", key):
                with self.assertRaises(AIProviderError) as ctx:
                    openrouter.complete_chat([{"role": "user", "content": "hello"}], subject="test")
                self.assertEqual(ctx.exception.status_code, 503)
                self.assertEqual(ctx.exception.detail, "AI provider is not configured.")

    def test_transient_failure_is_retried_then_succeeds(self):
        calls = []

        def handler(request):
            calls.append(1)
            if len(calls) == 1:
                return httpx.Response(429, headers={"Retry-After": "1"}, json={"error": "slow down"})
            return httpx.Response(200, json={
                "model": "vendor/model",
                "choices": [{"message": {"content": "ok"}}],
            })

        with self._client(handler) as client:
            result = client.complete([{"role": "user", "content": "hello"}], subject="test")

        self.assertEqual(result.content, "ok")
        self.assertEqual(len(calls), 2)
        self.assertEqual(self.sleeps, [1.0])

    def test_upstream_failures_map_to_safe_errors(self):
        def timeout_handler(request):
            raise httpx.ReadTimeout("timeout", request=request)

        cases = [
            ("unauthorized", lambda request: httpx.Response(401, json={"error": "bad key"}), 502, 1),
            ("credits", lambda request: httpx.Response(402, json={"error": "credits"}), 502, 1),
            ("rejected", lambda request: httpx.Response(400, json={"error": "bad model"}), 502, 1),
            ("server error", lambda request: httpx.Response(503, json={"error": "boom"}), 502, 2),
            ("timeout", timeout_handler, 504, 2),
            ("empty choices", lambda request: httpx.Response(200, json={"choices": []}), 502, 1),
            ("malformed body", lambda request: httpx.Response(200, text="not json"), 502, 1),
        ]
        for name, handler, status, expected_calls in cases:
            with self.subTest(name=name):
                calls = []

                def counting_handler(request, handler=handler):
                    calls.append(1)
                    return handler(request)

                with self._client(counting_handler) as client:
                    with self.assertRaises(AIProviderError) as ctx:
                        client.complete([{"role": "user", "content": "hello"}], subject="test")
                self.assertEqual(ctx.exception.status_code, status)
                self.assertEqual(len(calls), expected_calls)
                self.assertNotIn("sk-or-test-key", ctx.exception.detail)

    def test_input_guard_rejects_oversized_prompts_before_network(self):
        calls = []

        def handler(request):
            calls.append(1)
            return httpx.Response(200, json={
                "choices": [{"message": {"content": "ok"}}],
            })

        with self._client(handler, max_input_chars=10) as client:
            with self.assertRaises(AIProviderError) as ctx:
                client.complete([{"role": "user", "content": "x" * 11}], subject="test")

        self.assertEqual(ctx.exception.status_code, 413)
        self.assertEqual(calls, [])


class AIResearchEndpointTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.engine = create_engine(
            "sqlite:///" + str(Path(self.tmp.name) / "research.sqlite")
        )
        self.addCleanup(self.engine.dispose)
        research_records.create(self.engine)
        self.Session = sessionmaker(bind=self.engine)

    def _database(self):
        session = self.Session()
        try:
            yield session
        finally:
            session.close()

    def _client(self, authenticated=True):
        overrides = {get_db: self._database}
        if authenticated:
            overrides[require_researcher] = lambda: {
                "sub": "researcher-1",
                "role": "researcher",
            }
        patcher = patch.dict(app.dependency_overrides, overrides)
        patcher.start()
        self.addCleanup(patcher.stop)
        client = TestClient(app)
        self.addCleanup(client.close)
        return client

    def _records(self, kind=None):
        with self.Session() as db:
            query = select(research_records)
            if kind is not None:
                query = query.where(research_records.c.kind == kind)
            return [dict(row) for row in db.execute(query).mappings().all()]

    def _insert_chat_turn(self, record_id, conversation_id, submitted_by, message, reply):
        with self.engine.begin() as conn:
            conn.execute(research_records.insert().values(
                record_id=record_id,
                kind="chat_turn",
                submitted_by=submitted_by,
                conversation_id=conversation_id,
                created_at=datetime.now(timezone.utc),
                payload={"message": message, "reply": {"response": reply}},
            ))

    def test_personal_bot_requires_live_membership_on_both_services(self):
        from pydantic import SecretStr
        from app.db.accounts import metadata, users
        from app.grants import manage

        client = self._client(authenticated=False)
        metadata.create_all(self.engine)
        owner = "00000000-0000-4000-8000-000000000001"
        until = int(datetime.now(timezone.utc).timestamp()) + 600
        with self.Session.begin() as db:
            db.execute(users.insert().values(user_id=owner, google_subject="fixture",
                                             email="fixture@example.test", display_name="Fixture"))
            manage(db, "grant", owner, until, "paid")
        token = jwt.encode(dict(sub="bot", owner_id=owner, role="paper_bot", exp=until),
                           settings.SECRET_KEY, algorithm=settings.ALGORITHM)
        headers = {"Authorization": "Bearer " + token, "X-Paper-Owner": owner}
        service = "https://primary.example.test"
        verify = "/api/v1/auth/internal/paper-access"
        path = "/api/v1/ai/paper/mock-trades"
        memo = "/api/v1/ai/paper/research"
        body = {"instrument_id": "BTCUSD", "market_context": "Synthetic market observation",
                "research_question": "Which risks apply to this observation?"}

        def primary(url, **kwargs):
            self.assertEqual(url, service + verify)
            self.assertFalse(kwargs["follow_redirects"])
            self.assertFalse(kwargs["trust_env"])
            self.assertIsNone(kwargs["proxy"])
            self.assertNotIn("cookie", {k.lower() for k in kwargs["headers"]})
            response = client.post(verify, headers=kwargs["headers"], json=kwargs["json"])
            self.assertIn("no-store", response.headers["cache-control"])
            return response

        def revoke():
            with self.Session.begin() as db:
                manage(db, "revoke", owner)

        def delayed(*args, **kwargs):
            revoke()
            return _completion(dict(title="Discard", executive_summary="Sample", bull_case="Up",
                                    base_case="Range", bear_case="Down",
                                    invalidation_conditions=["Support lost"], confidence="low"))

        with (
            patch.object(settings, "PAPER_GRANT_ORIGIN", service),
            patch.object(settings, "PAPER_GRANT_PROXY", None),
            patch.object(settings, "PAPER_GRANT_SECRET", SecretStr("test" * 12)),
            patch("app.core.paper_access.httpx.post", side_effect=primary),
            patch.object(openrouter, "complete_chat", side_effect=delayed) as generate,
        ):
            self.assertEqual(client.post(verify, headers=headers, json={"owner_id": owner}).status_code, 401)
            active = client.get(path, headers=headers)
            self.assertEqual(active.status_code, 200)
            self.assertEqual(active.headers["cache-control"], "private, no-store")
            self.assertEqual(client.post(path, headers=headers).status_code, 403)
            revoked = client.get(path, headers=headers)
            self.assertEqual(revoked.status_code, 403)
            self.assertEqual(revoked.headers["cache-control"], "private, no-store")
            self.assertEqual(client.post(path, headers=headers).status_code, 403)
            self.assertEqual(client.post(memo, headers=headers, json=body).status_code, 403)
            self.assertEqual(generate.call_count, 1)
            self.assertEqual(self._records(), [])
            with self.Session.begin() as db:
                manage(db, "grant", owner, until, "invited")
            self.assertEqual(client.get(path, headers=headers).status_code, 200)
            self.assertEqual(client.post(memo, headers=headers, json=body).status_code, 403)
            self.assertEqual(generate.call_count, 2)
            self.assertEqual(self._records(), [])

    def test_grant_proxy_requires_explicit_configuration_and_never_retries_direct(self):
        from fastapi import HTTPException
        from pydantic import SecretStr
        from app.core.paper_access import check_grant

        target = "https://primary.example.test"
        proxy = "http://proxy.example.test:3128"
        with (
            patch.object(settings, "PAPER_GRANT_ORIGIN", target),
            patch.object(settings, "PAPER_GRANT_SECRET", SecretStr("fixture" * 8)),
            patch.object(settings, "PAPER_GRANT_PROXY", proxy),
            patch("app.core.paper_access.httpx.post") as post,
        ):
            post.return_value = httpx.Response(200, json={"owner_id": "A", "active": True})
            check_grant("A")
            self.assertEqual(post.call_args.args[0], target + "/api/v1/auth/internal/paper-access")
            self.assertEqual(post.call_args.kwargs["proxy"], proxy)
            self.assertFalse(post.call_args.kwargs["trust_env"])
            self.assertFalse(post.call_args.kwargs["follow_redirects"])
            post.reset_mock()
            post.side_effect = httpx.ProxyError("offline")
            with self.assertRaises(HTTPException) as caught:
                check_grant("A")
            self.assertEqual(caught.exception.status_code, 503)
            post.assert_called_once()
            post.reset_mock()
            for invalid in ("", "http://user@proxy.test:80", "http://proxy.test:81/path",
                            "http://proxy.test:99999", "socks5://proxy.test:1080"):
                with patch.object(settings, "PAPER_GRANT_PROXY", invalid), self.assertRaises(HTTPException):
                    check_grant("A")
            with patch.object(settings, "PAPER_GRANT_ORIGIN", "http://127.0.0.1:8999"), self.assertRaises(HTTPException):
                check_grant("A")
            post.assert_not_called()

    def test_membership_outage_or_invalid_response_fails_closed(self):
        from fastapi import HTTPException
        from pydantic import SecretStr
        from app.core.paper_access import check_grant

        with (
            patch.object(settings, "PAPER_GRANT_ORIGIN", "https://primary.example.test"),
            patch.object(settings, "PAPER_GRANT_SECRET", SecretStr("fixture" * 8)),
            patch("app.core.paper_access.httpx.post") as post,
        ):
            for result in [httpx.ReadTimeout("offline"), httpx.Response(302), httpx.Response(500),
                           httpx.Response(200, text="invalid"),
                           httpx.Response(200, json={"owner_id": "B", "active": True}),
                           httpx.Response(200, json={"owner_id": "A", "active": 1})]:
                post.side_effect = [result]
                with self.assertRaises(HTTPException) as caught:
                    check_grant("A")
                self.assertEqual(caught.exception.status_code, 503)
            post.reset_mock()
            with patch.object(settings, "PAPER_GRANT_SECRET", None), self.assertRaises(HTTPException):
                check_grant("A")
            with patch.object(settings, "PAPER_GRANT_ORIGIN", "http://primary.example.test"), self.assertRaises(HTTPException):
                check_grant("A")
            post.assert_not_called()

    @patch("app.api.v1.endpoints.ai_research.check_grant")
    def test_personal_bot_owner_isolation(self, verify_grant):
        client = self._client(authenticated=False)
        path = "/api/v1/ai/paper/mock-trades"
        memo = "/api/v1/ai/paper/research"
        a, b = ("00000000-0000-4000-8000-00000000000" + i for i in ("1", "2"))
        now = int(datetime.now(timezone.utc).timestamp())

        def headers(owner, **extra):
            claims = dict(sub="shared-bot", role="paper_bot", owner_id=owner, exp=now + 300)
            claims.update(extra)
            token = jwt.encode({k: v for k, v in claims.items() if v is not None},
                               settings.SECRET_KEY, algorithm=settings.ALGORITHM)
            return {"Authorization": "Bearer " + token, "X-Paper-Owner": owner}

        completion = _completion(dict(
            title="Synthetic memo", executive_summary="Sample", bull_case="Reclaim",
            base_case="Range", bear_case="Breakdown", invalidation_conditions=["Lost support"],
            confidence="low"))
        body = {"instrument_id": "BTCUSD", "market_context": "Synthetic market observation",
                "research_question": "Which risks apply to this observation?"}
        with patch.object(openrouter, "complete_chat", return_value=completion) as generate:
            for invalid in (headers(a, role="researcher"), headers(a, exp=None), headers(a, owner_id=None),
                            headers(a, sub=" "), headers("not-an-id"), headers(a, owner_id=b),
                            {"Authorization": headers(a)["Authorization"]}):
                self.assertEqual(client.get(path, headers=invalid).status_code, 403)
                self.assertEqual(client.post(path, headers=invalid).status_code, 403)
                self.assertEqual(client.post(memo, headers=invalid, json=body).status_code, 403)
            verify_grant.assert_not_called()
            legacy = "/api/v1/ai/mock-trades"
            self.assertEqual(client.get(legacy, headers=headers(a)).status_code, 403)
            self.assertEqual(client.post("/api/v1/ai/research", headers=headers(a), json=body).status_code, 403)
            generate.assert_not_called()
            self.assertEqual(self._records(), [])
            # Even an old researcher whose subject matches this UUID owns a separate namespace.
            old = headers(a, role="researcher", sub=a)
            self.assertEqual(client.post(legacy, headers=old).status_code, 200)
            self.assertEqual(client.get(path, headers=headers(a)).json()["samples"], [])
            first = client.post(path, headers=headers(a)).json()["sample"]
            self.assertEqual(client.post(path + "?cache_only=true", headers=headers(b)).status_code, 404)
            second = client.post(path, headers=headers(b)).json()["sample"]
            self.assertNotEqual(first["id"], second["id"])
            rotated = headers(a, sub="replacement-bot")
            self.assertEqual(client.post(path, headers=rotated).json(), {"sample": first, "cached": True})
            self.assertEqual(client.get(path, headers=rotated).json()["samples"], [first])
            self.assertEqual(client.get(path + "?offset=1", headers=rotated).json()["samples"], [])
            self.assertEqual(client.get(path, headers=headers(b)).json()["samples"], [second])
            self.assertEqual(len(client.get(legacy, headers=old).json()["samples"]), 1)
            self.assertEqual(client.post(memo, headers=rotated, json=body).status_code, 200)
            self.assertEqual(generate.call_count, 4)
            record, = self._records("personal_memo")
            self.assertEqual(record["submitted_by"], a)
            self.assertEqual(record["payload"]["generation"]["actor"], "replacement-bot")
            self.assertEqual({r["submitted_by"] for r in self._records("personal_mock_trade")}, {a, b})

    def test_mock_trade_cache_history_and_owner_boundary(self):
        path = "/api/v1/ai/mock-trades"
        client = self._client()
        completion = _completion(dict(
            title="Synthetic memo", executive_summary="Sample", bull_case="Reclaim",
            base_case="Range", bear_case="Breakdown", invalidation_conditions=["Lost support"],
            confidence="low"), usage={"total_tokens": 110})
        with patch.object(openrouter, "complete_chat", return_value=completion) as generate:
            self.assertEqual(client.post(path + "?cache_only=true").status_code, 404)
            self.assertEqual(client.post(path + "?cache_only=true&refresh=true").status_code, 422)
            generate.assert_not_called()
            first = client.post(path)
            self.assertEqual(first.status_code, 200, first.text)
            self.assertEqual(generate.call_args.kwargs["subject"], "researcher-1")
            self.assertFalse(first.json()["cached"])
            sample = first.json()["sample"]
            self.assertIn("SIMULATION", sample["input"]["market_context"])
            self.assertEqual(sample["output"]["bull_case"], "Reclaim")
            self.assertEqual(sample["generation"]["usage"], {"total_tokens": 110})
            self.engine.dispose()
            self.assertEqual(client.post(path).json(), {"cached": True, "sample": sample})
            generate.assert_called_once()
            self.assertEqual(len(self._records("mock_trade")), 1)
            second = client.post(path + "?refresh=true").json()["sample"]
            self.assertNotEqual(second["id"], sample["id"])
            self.assertEqual(client.post(path + "?cache_only=true").json()["sample"], second)
            history = client.get(path + "?limit=1")
            self.assertIn("no-store", history.headers["cache-control"])
            self.assertEqual(history.json(), {"samples": [second], "next_offset": 1})
            self.assertEqual(client.get(path + "?offset=1").json()["samples"], [sample])
            with patch.object(settings, "AI_MODEL", "different-model"):
                self.assertEqual(client.post(path + "?cache_only=true").status_code, 404)
            with patch.dict(app.dependency_overrides, {require_researcher: lambda: {"sub": "other"}}):
                self.assertEqual(client.get(path).json()["samples"], [])
                self.assertEqual(client.post(path + "?cache_only=true").status_code, 404)
            with patch.dict(app.dependency_overrides, {require_researcher: lambda: {}}):
                self.assertEqual(client.get(path).status_code, 403)
            self.assertEqual(generate.call_count, 2)
        with patch.object(openrouter, "complete_chat", return_value=_completion("invalid")):
            self.assertEqual(client.post(path + "?refresh=true").status_code, 502)
            self.assertEqual(client.post(path).json()["sample"], second)
        self.assertEqual(len(self._records("mock_trade")), 2)

    def test_console_verifies_signed_api_replay_and_history(self):
        from contextlib import nullcontext
        from pa_mock_trade import hosted

        client = self._client(authenticated=False)

        def connect(**kwargs):
            client.headers.update(kwargs["headers"])
            return nullcontext(client)

        completion = _completion(dict(
            title="Synthetic memo", executive_summary="Sample", bull_case="Reclaim",
            base_case="Range", bear_case="Breakdown", invalidation_conditions=["Lost support"],
            confidence="low"))
        with (patch.object(settings, "SECRET_KEY", "x" * 48),
              patch.object(openrouter, "complete_chat", return_value=completion) as generate,
              patch.object(httpx, "Client", side_effect=connect), patch("builtins.print")):
            for mode in ("api", "api", "history", "refresh"):
                self.assertEqual(hosted({"SECRET_KEY": settings.SECRET_KEY}, mode), 0)
            self.assertEqual(generate.call_count, 2)
        self.assertEqual([r["submitted_by"] for r in self._records("mock_trade")],
                         ["openrouter-smoke"] * 2)

    def test_mock_trade_requires_authentication(self):
        client = self._client(authenticated=False)
        with patch.object(settings, "DEBUG", False):
            for method in (client.get, client.post):
                self.assertEqual(method("/api/v1/ai/mock-trades").status_code, 401)

    def test_research_memo_calls_openrouter_and_persists_generation_metadata(self):
        model_payload = {
            "title": "Gold memo",
            "executive_summary": "Summary text.",
            "bull_case": "Bull case.",
            "base_case": "Base case.",
            "bear_case": "Bear case.",
            "invalidation_conditions": ["Gold below 2400"],
            "confidence": "medium",
            "sources": ["https://example.test/source"],
        }
        completion = Completion(
            content="```json\n" + json.dumps(model_payload) + "\n```",
            model="vendor/model",
            usage={"prompt_tokens": 20, "completion_tokens": 10, "total_tokens": 30},
        )
        with patch.object(openrouter, "complete_chat", return_value=completion) as complete:
            response = self._client().post("/api/v1/ai/research", json={
                "instrument_id": "XAUUSD",
                "market_context": "Spot gold near 2600 USD.",
                "research_question": "What would invalidate the thesis?",
                "evidence_classification": "ESTIMATE",
            })

        self.assertEqual(response.status_code, 200, response.text)
        body = response.json()
        self.assertEqual(body["title"], "Gold memo")
        self.assertIn(EVIDENCE_DISCLAIMER, body["executive_summary"])
        self.assertEqual(body["confidence"], "medium")
        self.assertEqual(body["evidence_classification"], "ESTIMATE")
        self.assertEqual(body["model_used"], "vendor/model")
        self.assertTrue(body["research_only"])
        self.assertTrue(body["not_financial_advice"])
        self.assertTrue(body["human_review_required"])
        messages = complete.call_args.args[0]
        self.assertEqual(messages[0]["role"], "system")
        self.assertIn("untrusted", messages[0]["content"])
        self.assertIn("What would invalidate the thesis?", messages[1]["content"])

        records = self._records("memo")
        self.assertEqual(len(records), 1)
        self.assertEqual(records[0]["submitted_by"], "researcher-1")
        generation = records[0]["payload"]["generation"]
        self.assertEqual(generation["provider"], "openrouter")
        self.assertEqual(generation["model"], "vendor/model")
        self.assertEqual(generation["prompt_version"], PROMPT_VERSION)
        self.assertEqual(generation["usage"]["total_tokens"], 30)
        self.assertNotIn("sk-or", json.dumps(records[0]["payload"]))

    def test_invalid_model_output_returns_502_without_persisting(self):
        valid = {
            "title": "Memo",
            "executive_summary": "Summary.",
            "bull_case": "Bull.",
            "base_case": "Base.",
            "bear_case": "Bear.",
            "invalidation_conditions": ["Condition"],
            "confidence": "medium",
            "sources": [],
        }
        bad_outputs = [
            "not json",
            json.dumps({"title": "missing fields"}),
            json.dumps({**valid, "confidence": "certain"}),
        ]
        for content in bad_outputs:
            with self.subTest(content=content), patch.object(
                openrouter, "complete_chat",
                return_value=Completion(content=content, model="vendor/model", usage={}),
            ):
                response = self._client().post("/api/v1/ai/research", json={
                    "instrument_id": "XAUUSD",
                    "market_context": "Spot gold near 2600 USD.",
                    "research_question": "Question?",
                })
                self.assertEqual(response.status_code, 502)
                self.assertEqual(
                    response.json()["detail"],
                    "AI provider returned an invalid response.",
                )
        self.assertEqual(self._records("memo"), [])

    def test_unconfigured_provider_fails_closed_and_saves_nothing(self):
        for provider, key in (("openai", None), ("openrouter", None)):
            with self.subTest(provider=provider), \
                    patch.object(settings, "AI_PROVIDER", provider), \
                    patch.object(settings, "OPENROUTER_API_KEY", key):
                response = self._client().post("/api/v1/ai/summarize", json={
                    "topic": "gold",
                    "texts": ["Synthetic source text."],
                })
                self.assertEqual(response.status_code, 503)
                self.assertEqual(response.json()["detail"], "AI provider is not configured.")
        self.assertEqual(self._records("summary"), [])

    def test_chat_rejects_missing_or_blank_subject(self):
        client = self._client(authenticated=False)
        with patch.object(openrouter, "complete_chat") as complete:
            for claims in ({}, {"sub": ""}, {"sub": "  "}):
                token = jwt.encode({"role": "researcher", **claims}, settings.SECRET_KEY, algorithm=settings.ALGORITHM)
                response = client.post("/api/v1/ai/chat", json={"message": "Hello"},
                                       headers={"Authorization": "Bearer " + token})
                self.assertEqual(response.status_code, 401)
            complete.assert_not_called()
        self.assertEqual(self._records(), [])

    def test_expired_researcher_token_refused_on_all_researcher_operations(self):
        client = self._client(authenticated=False)
        operations = {
            (method, path)
            for path, methods in app.openapi()["paths"].items()
            for method, operation in methods.items()
            if isinstance(operation, dict)
            and any("HTTPBearer" in scheme for scheme in operation.get("security", []))
        }
        expected = {("get", "/api/v1/" + route)
                    for route in ("transactions", "orders", "positions", "ai/mock-trades")}
        expected.update(("post", "/api/v1/" + route) for route in (
            "transaction-plans", "ai/research", "ai/mock-trades", "ai/signal", "ai/summarize", "ai/chat",
        ))
        expected.update({("get", "/api/v1/ai/paper/mock-trades"),
                         ("post", "/api/v1/ai/paper/mock-trades"),
                         ("post", "/api/v1/ai/paper/research")})
        self.assertEqual(operations, expected)
        with (
            patch.object(settings, "DEBUG", False),
            patch.object(openrouter, "complete_chat") as complete,
            patch("app.api.v1.endpoints.ai_research.save_record") as save_research,
            patch("app.api.v1.endpoints.transaction_plans.save_record") as save_plan,
        ):
            claims = {"sub": "synthetic-researcher", "role": "researcher"}
            def headers(exp):
                token = jwt.encode(dict(claims, exp=exp), settings.SECRET_KEY, algorithm=settings.ALGORITHM)
                return {"Authorization": "Bearer " + token}

            now = int(datetime.now(timezone.utc).timestamp())
            history = "/api/v1/ai/mock-trades"
            self.assertEqual(client.get(history, headers=headers(now + 300)).status_code, 200)
            expired = headers(now - 3600)
            for method, path in sorted(operations):
                with self.subTest(method=method, path=path):
                    response = client.request(method, path, headers=expired,
                                              **({"json": {}} if method == "post" else {}))
                    self.assertEqual(response.status_code, 401)
            save_research.assert_not_called()
            save_plan.assert_not_called()
            complete.assert_not_called()
            self.assertEqual(self._records(), [])

    def test_direct_ai_routes_reject_browser_sessions_and_wrong_role(self):
        client = self._client(authenticated=False)
        with patch.object(settings, "DEBUG", False), patch.object(openrouter, "complete_chat") as complete:
            viewer = jwt.encode({"sub": "synthetic-viewer", "role": "viewer"},
                                settings.SECRET_KEY, algorithm=settings.ALGORITHM)
            for method, route in [("GET", "mock-trades"), ("POST", "mock-trades"),
                                  ("POST", "research"), ("POST", "signal"),
                                  ("POST", "summarize"), ("POST", "chat")]:
                for headers, expected in [
                    ({}, 401),
                    ({"Cookie": "__Host-trade_qa_demo=public-sample-v2"}, 401),
                    ({"Cookie": "trade_web_session=" + "a" * 43}, 401),
                    ({"Authorization": "Bearer " + viewer}, 403),
                ]:
                    with self.subTest(route=route, method=method, expected=expected):
                        response = client.request(method, "/api/v1/ai/" + route, headers=headers,
                                                  **({"json": {}} if method == "POST" else {}))
                        self.assertEqual(response.status_code, expected)
            complete.assert_not_called()
            self.assertEqual(self._records(), [])

    def test_ai_endpoints_require_researcher_authentication(self):
        with patch.object(settings, "DEBUG", False), \
                patch.object(openrouter, "complete_chat") as complete:
            response = self._client(authenticated=False).post("/api/v1/ai/summarize", json={
                "topic": "gold",
                "texts": ["Synthetic source text."],
            })
        self.assertEqual(response.status_code, 401)
        complete.assert_not_called()
        self.assertEqual(self._records(), [])

    def test_provider_errors_are_returned_safely(self):
        with patch.object(
            openrouter, "complete_chat",
            side_effect=AIProviderError(504, "AI provider timed out."),
        ):
            response = self._client().post("/api/v1/ai/summarize", json={
                "topic": "gold",
                "texts": ["Synthetic source text."],
            })
        self.assertEqual(response.status_code, 504)
        self.assertEqual(response.json()["detail"], "AI provider timed out.")

    def test_summarize_returns_validated_summary_and_metadata(self):
        completion = _completion(
            {"summary": "Condensed summary.", "key_points": ["Point A", "Point B"]},
            model="vendor/summary",
            usage={"total_tokens": 9},
        )
        with patch.object(openrouter, "complete_chat", return_value=completion) as complete:
            response = self._client().post("/api/v1/ai/summarize", json={
                "topic": "Rates",
                "texts": ["Long source text."],
            })

        self.assertEqual(response.status_code, 200, response.text)
        body = response.json()
        self.assertEqual(body["key_points"], ["Point A", "Point B"])
        self.assertTrue(body["summary"].startswith("Condensed summary."))
        self.assertIn(EVIDENCE_DISCLAIMER, body["summary"])
        self.assertEqual(body["evidence_classification"], "HYPOTHESIS")
        self.assertEqual(body["model_used"], "vendor/summary")
        self.assertTrue(body["research_only"])
        self.assertTrue(body["not_financial_advice"])
        self.assertTrue(body["human_review_required"])
        self.assertIn("Long source text.", complete.call_args.args[0][1]["content"])
        records = self._records("summary")
        self.assertEqual(records[0]["payload"]["generation"]["model"], "vendor/summary")
        self.assertEqual(records[0]["payload"]["generation"]["prompt_version"], PROMPT_VERSION)

    def test_chat_uses_submitter_scoped_history_and_context(self):
        self._insert_chat_turn("turn-1", "chat-1", "researcher-1", "Earlier question", "Earlier answer")
        self._insert_chat_turn("turn-2", "chat-1", "someone-else", "Other question", "Other answer")
        completion = _completion(
            {"response": "New answer.", "sources": ["source-a"]},
            model="vendor/chat",
            usage={"completion_tokens": 2},
        )
        calls = []

        def fake_complete(messages, *, subject):
            self.assertEqual(subject, "researcher-1")
            calls.append(messages)
            return completion

        with patch.object(openrouter, "complete_chat", side_effect=fake_complete):
            response = self._client().post("/api/v1/ai/chat", json={
                "conversation_id": "chat-1",
                "message": "Follow-up",
                "context": {"gold": 2600},
            })
            generated = self._client().post("/api/v1/ai/chat", json={"message": "New thread"})

        self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual(generated.status_code, 200, generated.text)
        body = response.json()
        self.assertEqual(body["conversation_id"], "chat-1")
        self.assertEqual(body["sources"], ["source-a"])
        self.assertEqual(body["model_used"], "vendor/chat")
        self.assertTrue(body["research_only"])
        self.assertTrue(body["not_financial_advice"])
        self.assertTrue(body["human_review_required"])
        self.assertIn(EVIDENCE_DISCLAIMER, body["response"])
        self.assertTrue(generated.json()["conversation_id"].startswith("CHAT-"))

        messages = calls[0]
        self.assertEqual(messages[0]["role"], "system")
        pairs = [(item["role"], item["content"]) for item in messages]
        self.assertIn(("user", "Earlier question"), pairs)
        self.assertIn(("assistant", "Earlier answer"), pairs)
        combined = "\n".join(content for _, content in pairs)
        self.assertNotIn("Other question", combined)
        self.assertIn("gold", combined)
        self.assertIn("Follow-up", combined)

        records = self._records("chat_turn")
        self.assertEqual(len(records), 4)
        new_turn = next(
            record for record in records
            if record["payload"].get("message") == "Follow-up"
        )
        self.assertEqual(new_turn["conversation_id"], "chat-1")
        self.assertEqual(new_turn["payload"]["generation"]["model"], "vendor/chat")
        self.assertEqual(new_turn["payload"]["generation"]["prompt_version"], PROMPT_VERSION)

    def test_signal_remains_deterministic_without_openrouter(self):
        with patch.object(
            openrouter, "complete_chat",
            side_effect=AssertionError("LLM must not be called"),
        ) as complete:
            trend = self._client().post("/api/v1/ai/signal", json={
                "instrument_id": "INSTR-US-DEMO-001",
                "strategy_family": "trend",
                "prices": [100.0 + index for index in range(31)],
            })
            unsupported = self._client().post("/api/v1/ai/signal", json={
                "instrument_id": "INSTR-US-DEMO-001",
                "strategy_family": "breakout",
                "prices": [100.0, 101.0],
            })
        self.assertEqual(trend.status_code, 200, trend.text)
        self.assertEqual(trend.json()["strategy_family"], "trend")
        self.assertEqual(trend.json()["currency"], "USD")
        self.assertTrue(trend.json()["human_review_required"])
        self.assertEqual(unsupported.status_code, 200, unsupported.text)
        self.assertEqual(unsupported.json()["side"], "HOLD")
        self.assertEqual(unsupported.json()["currency"], "USD")
        complete.assert_not_called()
        self.assertEqual(len(self._records("signal")), 2)

    def test_request_size_limits_are_enforced_before_provider_call(self):
        with patch.object(openrouter, "complete_chat") as complete:
            client = self._client()
            too_long_context = client.post("/api/v1/ai/research", json={
                "instrument_id": "XAUUSD",
                "market_context": "x" * 8001,
                "research_question": "Question?",
            })
            too_long_message = client.post("/api/v1/ai/chat", json={"message": "x" * 8001})
            too_much_text = client.post("/api/v1/ai/summarize", json={
                "topic": "Rates",
                "texts": ["x" * 8000, "y" * 8000, "z" * 1],
            })
        self.assertEqual(too_long_context.status_code, 422)
        self.assertEqual(too_long_message.status_code, 422)
        self.assertEqual(too_much_text.status_code, 422)
        complete.assert_not_called()
        self.assertEqual(self._records(), [])


if __name__ == "__main__":
    unittest.main()
