import io
import json
import sqlite3
import tempfile
import unittest
from contextlib import closing
from pathlib import Path
from unittest.mock import patch

from backend.app import market_data as market


class MarketDataTest(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.directory = Path(folder.name)

    def fetch(self, symbols, payload):
        with patch.object(market, "urlopen", side_effect=lambda *args, **kw: io.BytesIO(json.dumps(payload).encode())):
            return market.collect(symbols, self.directory)

    def test_watchdog_failure_deduplication_stale_and_recovery(self):
        from datetime import datetime, timedelta, timezone
        from backend.app.collection_health import monitor
        now = datetime.now(timezone.utc)
        rate = {"base":"EUR", "quote":"USD", "rate":1.1234, "date":now.date().isoformat()}
        events = []
        def inspect(seconds):
            row = next(item for item in market.read_snapshot(self.directory)["series"]
                       if item["symbol"] == "EURUSD")
            # The recovery fetch may finish well after the start of the test.
            retrieved = datetime.fromisoformat(row["lastAttempt"]["retrievedAt"].replace("Z", "+00:00"))
            at = retrieved + timedelta(seconds=seconds)
            return monitor(self.directory, self.directory / "alerts.sqlite", "EURUSD",
                           at, 600, 6 * 86400, events.append)
        self.fetch(["EURUSD"], rate)
        self.assertEqual(inspect(5), "healthy")
        with patch.object(market, "urlopen", side_effect=OSError("private diagnostic")):
            market.collect(["EURUSD"], self.directory)
        for _ in range(2):
            self.assertEqual(inspect(6), "retrieval-failed")
        self.assertEqual(len(events), 1)
        self.assertNotIn("private diagnostic", str(events))
        self.assertEqual(market.read_snapshot(self.directory)["series"][1]["observation"]["observedAt"], rate["date"])
        self.fetch(["EURUSD"], rate)
        self.assertEqual(inspect(10), "healthy")
        self.assertEqual(events[-1]["status"], "healthy")
        self.assertEqual(inspect(600), "healthy")
        self.assertEqual(inspect(601), "attempt-overdue-or-invalid")
        with tempfile.TemporaryDirectory() as old:
            old = Path(old)
            self.directory, original = old, self.directory
            self.fetch(["EURUSD"], dict(rate, date="2000-01-01"))
            self.assertEqual(inspect(15), "observation-stale-or-invalid")
            self.directory = original

    def test_retry_revision_and_failed_retrieval_preserve_evidence(self):
        rate = {"base": "EUR", "quote": "USD", "rate": 1.1234, "date": "2025-01-02"}
        self.assertEqual(self.fetch(["EURUSD"], rate)[0]["status"], "saved")
        self.assertEqual(self.fetch(["EURUSD"], rate)[0]["status"], "unchanged")
        self.fetch(["EURUSD"], dict(rate, rate=1.125))
        self.fetch(["EURUSD"], rate)
        self.assertEqual(self.fetch(["EURUSD"], dict(rate, quote="GBP"))[0]["status"], "error")
        latest = json.loads((self.directory / "latest.json").read_text())
        eur = next(row for row in latest["series"] if row["symbol"] == "EURUSD")
        self.assertEqual(eur["lastAttempt"]["status"], "error")
        self.assertEqual(eur["observation"]["value"], "1.1234")
        self.assertEqual(eur["observation"]["observedAt"], "2025-01-02")
        self.assertEqual(self.fetch(["XAUUSD"], [])[0]["status"], "empty")
        with closing(sqlite3.connect(self.directory / "observations.sqlite")) as db:
            self.assertEqual(db.execute("SELECT COUNT(*) FROM observations").fetchone()[0], 2)
            self.assertEqual(db.execute("SELECT COUNT(payload) FROM retrievals").fetchone()[0], 6)

    def test_expanded_pairs_use_previous_minute_even_for_unchanged_trades(self):
        self.assertEqual(len(market.FEEDS), 16)
        for minute, value, expected in [(0, "100", None), (1, "101", "100"),
                                        (2, "101", "101"), (5, "103", None)]:
            stamp = f"2025-01-01T12:0{minute}:00.000Z"
            trade = ("SOLUSD", stamp, b"[]", (stamp, value, value), None)
            with patch.object(market, "retrieve", return_value=trade):
                market.collect(["SOLUSD"], self.directory)
            rows = market.read_snapshot(self.directory)["series"]
            sol = next(row for row in rows if row["symbol"] == "SOLUSD")
            self.assertEqual(sol.get("minuteBaseline"), expected)

    def test_gold_quote_preserves_provider_timestamp_and_unit(self):
        gold = {"symbol": "XAU", "currency": "USD", "price": 2600.125, "updatedAt": "2025-01-02T14:00:00+02:00"}
        self.fetch(["XAUUSD"], gold)
        gold_row = json.loads((self.directory / "latest.json").read_text())["series"][0]
        self.assertEqual(gold_row["unit"], "USD per troy ounce")
        self.assertEqual(gold_row["observation"]["observedAt"], "2025-01-02T12:00:00.000Z")
        self.assertEqual(gold_row["observation"]["value"], "2600.125")

    def test_closed_bars_are_idempotent_and_partial_bars_are_skipped(self):
        start = market.boundary_millis("2025-01-01")
        rows = [[start + i * 60000, "2", "3", "1", "2.5", "12", start + (i+1) * 60000 - 1] for i in range(2)]
        with patch.object(market, "urlopen", side_effect=lambda *a, **kw: io.BytesIO(json.dumps(rows).encode())):
            args = ("BTCUSD", "1m", "2025-01-01", "2025-01-01T00:01:30Z", self.directory)
            self.assertEqual(market.ingest_bars(*args)["inserted"], 1)
            self.assertEqual(market.ingest_bars(*args)["inserted"], 0)
        with self.assertRaises(ValueError):
            market.ingest_bars("XAUUSD", *args[1:])
