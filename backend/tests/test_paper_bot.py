from concurrent.futures import ThreadPoolExecutor
from dataclasses import replace
from decimal import Decimal
import json
from pathlib import Path
import sqlite3
import tempfile
import unittest
from unittest.mock import patch
from uuid import uuid4

import httpx

from app.ai.paper_bot import Session, fixture, history, run_tick
from app.ai.paper_proposal import plan_paper
from app.ai.free_research import payload
from app.db.ai_audit import AuditLedger, DuplicateRequest, PendingReview, QuotaExceeded


class SimulationTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.path = Path(temp.name) / "audit.db"
        self.ledger = AuditLedger(self.path)
        self.ledger.prepare()
        self.active = True
        self.session = Session(uuid4(), uuid4(), lambda owner, actor: self.active)
        self.wallet, self.markets = fixture(1000)
        self.model = "fixture/research:free"
        self.sent = []
        self.reply = {"model": self.model, "usage": {"cost": 0, "hidden": "private"},
                      "choices": [{"finish_reason": "stop", "message": {"role": "assistant",
                          "content": '{"ranked":["BTCUSD"]}', "reasoning": "private"}}]}

    def respond(self, req):
        self.sent.append(req)
        return httpx.Response(200, json=self.reply)

    def tick(self, handler=None, **updates):
        args = dict(session=self.session, ledger=self.ledger, wallet=self.wallet, markets=self.markets,
                    favorites=["ETHUSD"], request_id=uuid4(), model=self.model, clock=lambda: 1000,
                    transport=httpx.MockTransport(handler or self.respond))
        return run_tick(**{**args, **updates})

    def test_exact_cash_and_reserved_holdings(self):
        self.reply["choices"][0]["message"]["content"] = '{"ranked":["BTCUSD","ETHUSD"]}'
        report = self.tick()
        eth, btc = report["plans"]
        self.assertEqual((eth.symbol, eth.ask_skip, eth.ask_units), ("ETHUSD", "no_holdings", 0))
        self.assertEqual((btc.spendable, btc.bid_units, btc.bid_cost, btc.ask_units),
                         (70, Decimal("4.9"), Decimal("49.49"), Decimal("1.8")))
        self.assertEqual(report["ranked"], ["BTCUSD", "ETHUSD"])
        request = json.loads(self.sent[0].content)
        self.assertEqual(request["provider"]["max_price"], dict(prompt=0, completion=0, request=0))
        self.assertFalse(request["provider"]["allow_fallbacks"])
        for row in json.loads(request["messages"][1]["content"]):
            self.assertEqual(set(row), {"symbol", "bid", "ask"})
        a = history(self.session, AuditLedger(self.path))
        self.assertEqual(json.loads(a[0]["payload"]), request)
        self.assertNotIn("private", str(a))
        self.assertEqual(history(replace(self.session, owner=uuid4()), self.ledger), [])
        self.assertEqual(history(self.session, self.ledger), a)

    def test_reject_bad_market_states_without_calls(self):
        first = self.markets[0]
        for kwargs in (dict(quoted_at=879), dict(quoted_at=1001), dict(bid=11),
                       dict(ask="10.101"), dict(liquidity=0), dict(reserved_units=4),
                       dict(min_value=10000), dict(fee_rate=1)):
            result = self.tick(markets=[replace(first, **kwargs)])
            self.assertEqual(result["status"], "no_eligible_pair")
        self.assertFalse(self.sent)
        self.assertEqual(history(self.session, self.ledger), [])

    def test_base_fees_and_zero_cash(self):
        first = replace(self.markets[0], fee_asset="base", fixed_fee="0.1")
        plan, = plan_paper(replace(self.wallet, order_cap=0), [first], favorites=[], now=1000)
        self.assertEqual(plan.bid_units, 0)
        self.assertEqual(plan.ask_units, Decimal("1.6"))
        with self.assertRaises(ValueError):
            replace(self.wallet, cash=1.5)

    def test_fail_closed_before_send(self):
        with self.assertRaises(ValueError):
            self.tick(model="fixture/paid")
        with self.assertRaises(ValueError):
            payload(self.model, [dict(symbol="BTCUSD", bid="1", ask="2", wallet="secret")])
        with self.assertRaises(ValueError):
            self.tick(transport=None)
        with self.assertRaises(sqlite3.Error):
            self.tick(ledger=AuditLedger(self.path.with_suffix(".absent")))
        self.assertFalse(self.sent)

    def test_invalid_outputs_never_persist_or_size(self):
        for change in (dict(model="paid"), dict(model=None), dict(usage={}), dict(usage={"cost": 1}),
                       dict(choices=[]), dict(choices=[{"finish_reason": "stop",
                       "message": {"role": "assistant","content": '{"ranked":["SECRET"]}'}}])):
            self.assertEqual(self.tick(lambda r: httpx.Response(200, json={**self.reply, **change}))["status"], "invalid")
        self.assertEqual(self.tick(lambda r: httpx.Response(200, content=b"x"*65537))["status"], "invalid")
        self.assertTrue(all(r["response"] is None for r in history(self.session, self.ledger)))

    def test_ambiguous_envelope_and_abstentions(self):
        raw = json.dumps(self.reply)
        for text in (raw.replace('"cost": 0', '"cost": 1, "cost": 0'),
                     raw.replace('"cost": 0', '"cost": 1e-400'),
                     raw.replace('"content":', '"function_call": {}, "content":'),
                     raw.replace('"content":', '"tool_calls": [], "content":')):
            result = self.tick(lambda r: httpx.Response(200, content=text))
            self.assertEqual(result["status"], "invalid")
        self.reply["choices"][0]["message"]["content"] = '{"ranked":[]}'
        report = self.tick()
        self.assertEqual(report["status"], "abstain")
        self.assertFalse(report["plans"])

    def test_no_retry_and_denied_response_storage(self):
        for code in (302, 402, 429, 503):
            def handler(request):
                self.sent.append(request)
                return httpx.Response(code, text="private")
            result = self.tick(handler, scheduled=True, session=replace(self.session, owner=uuid4()))
            self.assertFalse(result["plans"])
        self.assertEqual(len(self.sent), 4)
        self.assertNotIn("private", str(history(self.session, self.ledger)))

    def test_grant_revoked_during_inference(self):
        def revoke(request):
            self.active = False
            return self.respond(request)
        with self.assertRaises(PermissionError):
            self.tick(revoke)
        with self.assertRaises(PermissionError):
            history(self.session, self.ledger)
        self.active = True
        record = history(self.session, self.ledger)[0]
        self.assertEqual(record["status"], "revoked")
        self.assertIsNone(record["response"])

    def test_no_lock_during_io_and_stale_on_return(self):
        def respond(request):
            db = sqlite3.connect(self.path, timeout=0)
            try:
                db.execute("BEGIN IMMEDIATE")
                self.assertEqual(db.execute("SELECT status FROM ai_attempts").fetchone()[0], "pending")
            finally:
                db.close()
            return self.respond(request)
        times = iter([1000, 1121])
        self.assertEqual(self.tick(respond, clock=lambda: next(times))["status"], "abstain")

    def test_atomic_duplicate_under_concurrency(self):
        key = uuid4()
        def run(_):
            try:
                return self.tick(request_id=key, ledger=AuditLedger(self.path))["status"]
            except DuplicateRequest:
                return "duplicate"
        with ThreadPoolExecutor(max_workers=4) as pool:
            self.assertCountEqual(pool.map(run, range(4)), ["review"] + ["duplicate"]*3)
        self.assertEqual(len(self.sent), 1)

    def test_unfinished_attempt_blocks_owner_after_restart(self):
        with patch.object(self.ledger, "_finish", side_effect=sqlite3.OperationalError):
            with self.assertRaises(sqlite3.OperationalError):
                self.tick()
        reopened = AuditLedger(self.path)
        self.assertEqual(history(self.session, reopened)[0]["status"], "pending")
        with self.assertRaises(PendingReview):
            self.tick(ledger=reopened)
        self.assertEqual(len(self.sent), 1)
        self.assertEqual(self.tick(ledger=reopened, session=replace(
            self.session, owner=uuid4()))["status"], "review")

    def test_scheduled_deduplication_across_jobs(self):
        self.tick(scheduled=True)
        with self.assertRaises(DuplicateRequest):
            self.tick(scheduled=True, markets=self.markets[::-1])
        self.assertEqual(len(self.sent), 1)

    def test_shared_rolling_quota(self):
        with patch("app.db.ai_audit.time.time", return_value=10000) as now:
            for _ in range(16):
                self.tick()
            with self.assertRaises(QuotaExceeded):
                self.tick(session=replace(self.session, owner=uuid4()))
            for _ in range(4):
                self.tick(scheduled=True, session=replace(self.session, owner=uuid4()))
            with self.assertRaises(QuotaExceeded):
                self.tick(scheduled=True, session=replace(self.session, owner=uuid4()))
            now.return_value += 61
            for _ in range(20):
                self.tick(scheduled=True, session=replace(self.session, owner=uuid4()))
            now.return_value += 61
            with self.assertRaises(QuotaExceeded):
                self.tick(scheduled=True, session=replace(self.session, owner=uuid4()))
            now.return_value += 86401
            self.tick()
