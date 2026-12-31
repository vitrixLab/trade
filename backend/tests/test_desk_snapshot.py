"""Integration tests for observation-only public quotes and demo recovery."""
from dataclasses import replace
from pathlib import Path
import tempfile
import time
import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient

from app.ai.demo_book import DemoBook
from app.ai.desk_quotes import Quote, QuoteUnavailable
from app.ai.paper_bot import FIXTURE_MODEL
from paper_desk import HOST, create_app


class SnapshotTests(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.path = Path(directory.name) / "simulation.sqlite"
        self.book = DemoBook(self.path)
        self.now = int(time.time())
        self.quotes = {
            symbol: Quote(symbol, price, price + 1, self.now, 2, 3, 200)
            for symbol, price in [("SOLUSD", 10000), ("ETHUSD", 300000), ("BTCUSD", 10000000)]
        }

    def test_observation_uses_wallet_without_mutations(self):
        self.book.change("place", 0, self.now, symbol="BTCUSD", side="ask", lots=5)
        before = self.book.view(self.now)
        data = self.book.observe(self.quotes, self.now, 30)
        self.assertEqual(data["revision"], 1)
        self.assertEqual([row["symbol"] for row in data["quotes"]], ["BTCUSD", "ETHUSD", "SOLUSD"])
        self.assertEqual(data["quotes"][0]["bid_units"], "0.009")
        self.assertEqual(data["quotes"][0]["ask_units"], "0")
        self.assertEqual(self.book.view(self.now), before)

    def test_reject_bad_or_missing_pair(self):
        for updates in (dict(symbol="BTCUSDT"), dict(quoted_at=self.now-31),
                        dict(quoted_at=self.now+1), dict(bid=10000001)):
            bad = replace(self.quotes["BTCUSD"], **updates)
            with self.assertRaises(ValueError):
                self.book.observe({**self.quotes, "BTCUSD": bad}, self.now, 30)
        with self.assertRaises(ValueError):
            self.book.observe({}, self.now, 30)

    def test_route_is_manual_and_rate_limited(self):
        with patch("app.ai.desk_quotes.fetch_quotes", return_value=self.quotes) as fetch, TestClient(
                create_app(self.path), base_url="http://" + HOST) as client:
            headers = {"x-desk": "simulation"}
            self.assertEqual(client.get("/api/quotes", headers=headers).status_code, 403)
            client.get("/")
            client.get("/api/book")
            self.assertEqual(client.get("/api/quotes").status_code, 403)
            fetch.assert_not_called()
            response = client.get("/api/quotes", headers=headers)
            self.assertEqual(response.status_code, 200)
            self.assertEqual(response.headers["cache-control"], "no-store")
            self.assertEqual(len(response.json()["quotes"]), 3)
            self.assertEqual(client.get("/api/quotes", headers=headers).status_code, 429)
            fetch.assert_called_once()

    def test_outage_never_falls_back_to_fixture(self):
        with patch("app.ai.desk_quotes.fetch_quotes", side_effect=QuoteUnavailable()), TestClient(
                create_app(self.path), base_url="http://" + HOST) as client:
            client.get("/")
            r = client.get("/api/quotes", headers={"x-desk": "simulation"})
            self.assertEqual(r.status_code, 503)
            self.assertNotIn("quotes", r.json())

    def test_only_abandoned_fixture_is_recovered(self):
        for model, expected in [(FIXTURE_MODEL, "interrupted"), ("other/model:free", "pending")]:
            self.book.audit._reserve(str(self.book.session.owner), str(self.book.session.actor),
                                     model, {"model":model}, False, "snapshot")
            self.book.recover_fixture(self.now + 60)
            self.assertEqual(self.book.view(self.now)["runs"][0]["status"], "pending")
            self.book.recover_fixture(self.now + 400)
            self.assertEqual(self.book.view(self.now)["runs"][0]["status"], expected)

    def test_pause_during_research_cannot_advance_last_step(self):
        self.book.change("start", 0, self.now)
        def pause(*args, **kwargs):
            self.book.change("pause", 1, self.now + 3600)
            return {"status": "review"}
        with patch("app.ai.demo_book.run_tick", side_effect=pause):
            self.book.research(self.now + 3600, scheduled=True)
        self.assertIsNone(self.book.view(self.now)["due"])
        self.book.change("start", 2, self.now + 3601)
        self.assertEqual(self.book.research(self.now + 7201, scheduled=True), "review")
