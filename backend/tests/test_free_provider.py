"""No real API keys, network connections, wallet or application database."""
from pathlib import Path
import json
import tempfile
import unittest
from uuid import uuid4

import httpx

from app.ai.free_provider import FreeProvider
from app.ai.paper_bot import Session, fixture, history, run_tick
from app.db.ai_audit import AuditLedger, QuotaExceeded


class FreeProviderTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.ledger = AuditLedger(Path(folder.name) / "attempts.sqlite")
        self.ledger.prepare()
        self.active = True
        self.session = Session(uuid4(), uuid4(), lambda *_: self.active)
        self.model = "example/model:free"
        self.catalog = {"id": self.model, "context_length": 8192,
                        "supported_parameters": ["max_tokens"],
                        "pricing": {"prompt": "0", "completion": "0", "request": "0"}}
        self.remaining = 15
        self.calls = []
        self.key = "never-record-this-fake-key"
        self.reply = {"model": self.model, "usage": {"cost": 0},
                      "choices": [{"finish_reason": "stop",
                                   "message": {"role": "assistant","content": '{"ranked":["BTCUSD"]}'}}]}

    def handle(self, req):
        self.assertEqual(req.url.host, "openrouter.ai")
        self.assertEqual(req.headers["authorization"], "Bearer " + self.key)
        self.calls.append((req.method, req.url.path))
        if req.url.path == "/api/v1/key":
            return httpx.Response(200, json={"data": {
                "free_model_daily_requests": {"remaining": self.remaining}}})
        if req.url.path == "/api/v1/models":
            return httpx.Response(200, json={"data": [self.catalog]})
        self.assertEqual(req.url.path, "/api/v1/chat/completions")
        body = json.loads(req.content)
        self.assertEqual(body["model"], self.model)
        self.assertTrue(body["provider"]["zdr"])
        self.assertNotIn(str(self.session.owner), str(body))
        self.assertNotIn("holdings", str(body))
        return httpx.Response(200, json=self.reply)

    def tick(self, handler=None, **kwargs):
        provider = FreeProvider(self.model, self.key, transport=httpx.MockTransport(handler or self.handle))
        return run_tick(self.session, self.ledger, *fixture(1000), ["BTCUSD"], request_id=uuid4(),
                        model=self.model, provider=provider, clock=lambda: 1000, **kwargs)

    def test_verified_one_request(self):
        self.assertEqual(self.tick()["status"], "review")
        self.assertEqual(self.calls, [("GET", "/api/v1/key"), ("GET", "/api/v1/models"),
                                      ("POST", "/api/v1/chat/completions")])
        records = history(self.session, self.ledger)
        self.assertEqual(records[0]["status"], "success")
        self.assertNotIn(self.key, str(records))

    def test_unverified_budget(self):
        for self.remaining in (0, None, True, "50", -1):
            self.assertFalse(self.tick()["plans"])
        self.assertEqual(self.calls, [("GET", "/api/v1/key")] * 5)

    def test_pricing_context_and_capabilities(self):
        original = self.catalog.copy()
        for change in ({"pricing": {}}, {"pricing": {**original["pricing"], "request": "1e-400"}},
                       {"pricing": {**original["pricing"], "other": "1"}},
                       {"supported_parameters": []}, {"context_length": 512}, {"id": "another/id:free"}):
            self.catalog = {**original, **change}
            self.assertEqual(self.tick()["status"], "invalid")
        self.assertFalse(any(method == "POST" for method, _ in self.calls))

    def test_refuse_redirect_and_schedule(self):
        def redirect(request):
            self.calls.append(request.url.host)
            return httpx.Response(307, headers={"location": "https://elsewhere.invalid"})
        self.assertFalse(self.tick(redirect)["plans"])
        with self.assertRaises(ValueError):
            self.tick(scheduled=True)
        self.assertEqual(self.calls, ["openrouter.ai"])

    def test_revoke_after_preflight(self):
        def revoke(req):
            self.active = False
            return self.handle(req)
        with self.assertRaises(PermissionError):
            self.tick(revoke)
        self.assertFalse(any(method == "POST" for method, _ in self.calls))

    def test_invalid_exponent(self):
        def invalid(req):
            if req.method == "POST":
                return httpx.Response(200, content=b'{"cost":1e9999999999999999999999999}')
            return self.handle(req)
        self.assertEqual(self.tick(invalid)["status"], "invalid")

    def test_cooldown_is_shared_after_restart(self):
        def limited(req):
            if req.method == "POST":
                return httpx.Response(429, headers={"Retry-After": "3600"})
            return self.handle(req)
        self.assertEqual(self.tick(limited)["status"], "rate_limited")
        self.ledger = AuditLedger(self.ledger.path)
        with self.assertRaises(QuotaExceeded):
            self.tick()

    def test_refusal_and_wrong_role(self):
        message = self.reply["choices"][0]["message"]
        message["role"] = "user"
        self.assertEqual(self.tick()["status"], "invalid")
        message.update(role="assistant", refusal="declined")
        self.assertEqual(self.tick()["status"], "invalid")

    def test_cleanup_failure_discards_result(self):
        class BrokenClose(httpx.MockTransport):
            def close(self):
                raise httpx.ReadError("fixture error")
        provider = FreeProvider(self.model, self.key, transport=BrokenClose(self.handle))
        report = run_tick(self.session, self.ledger, *fixture(1000), [], request_id=uuid4(),
                          model=self.model, provider=provider, clock=lambda: 1000)
        self.assertEqual(report["status"], "unavailable")
        self.assertFalse(report["plans"])
        self.assertIsNone(history(self.session, self.ledger)[0]["response"])
