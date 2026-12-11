import io
import json
import sqlite3
import tempfile
import unittest
from contextlib import closing, redirect_stdout
from datetime import datetime, timezone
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

    def collect_at(self, symbol, payload, retrieved, visible=None):
        response = (symbol, retrieved, json.dumps(payload).encode(), market.normalize(symbol, payload), None)
        with (
            patch.object(market, "retrieve", return_value=response),
            patch.object(market, "datetime", wraps=datetime) as clock,
        ):
            clock.now.return_value = datetime.fromisoformat(visible or retrieved)
            return market.collect((symbol,), self.directory)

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

    def test_as_of_reads_only_retrieved_revisions_including_a_reversion(self):
        symbol = "EURUSD"
        rate = {"base": "EUR", "quote": "USD", "date": "2025-01-02"}
        snapshots = [
            ("2025-01-02T12:00:00.000Z", dict(rate, rate="1.10")),
            ("2025-01-02T12:10:00.000Z", dict(rate, rate="1.25")),
            ("2025-01-02T12:12:00.000Z", dict(rate, rate="9.99", date="2025-01-03")),
            ("2025-01-02T12:15:00.000Z", dict(rate, rate="1.10")),
        ]
        for retrieved, payload in snapshots:
            self.collect_at(symbol, payload, retrieved)
        failed = (symbol, "2025-01-02T12:14:00.000Z", b"invalid", None, "invalid response")
        with (
            patch.object(market, "retrieve", return_value=failed),
            patch.object(market, "datetime", wraps=datetime) as clock,
        ):
            clock.now.return_value = datetime.fromisoformat(failed[1])
            market.collect((symbol,), self.directory)

        with closing(market.connect(self.directory)) as db:
            self.assertEqual(market.history(db, symbol, 1)[0]["value"], "9.99")
            for cutoff, expected in (
                ("2025-01-02T11:59:59.999Z", []),
                ("2025-01-02T13:09:59.999+01:00", [("1.1", snapshots[0][0])]),
                ("2025-01-02T12:10:00Z", [("1.25", snapshots[1][0])]),
                ("2025-01-02T12:14:00Z", [("1.25", snapshots[1][0])]),
                ("2025-01-02T12:15:00Z", [("1.1", snapshots[3][0])]),
            ):
                with self.subTest(cutoff=cutoff):
                    rows = market.history_as_of(db, symbol, 10, datetime.fromisoformat(cutoff))
                    self.assertEqual([(row["value"], row["retrievedAt"]) for row in rows], expected)
            with self.assertRaisesRegex(ValueError, "UTC offset"):
                market.history_as_of(db, symbol, 10, datetime(2025, 1, 2, 12))

        cli_args = ["market_data", "--directory", str(self.directory), "history", symbol,
                    "--as-of", "2025-01-02T12:10:00Z", "--limit", "1"]
        with patch("sys.argv", cli_args), redirect_stdout(io.StringIO()) as output:
            self.assertEqual(market.main(), 0)
        self.assertEqual(json.loads(output.getvalue())[0]["value"], "1.25")

    def test_gold_quote_preserves_provider_timestamp_and_unit(self):
        gold = {"symbol": "XAU", "currency": "USD", "price": 2600.125, "updatedAt": "2025-01-02T14:00:00+02:00"}
        self.fetch(["XAUUSD"], gold)
        gold_row = json.loads((self.directory / "latest.json").read_text())["series"][0]
        self.assertEqual(gold_row["unit"], "USD per troy ounce")
        self.assertEqual(gold_row["observation"]["observedAt"], "2025-01-02T12:00:00.000Z")
        self.assertEqual(gold_row["observation"]["value"], "2600.125")

    def test_as_of_intraday_requires_both_event_and_retrieval_before_cutoff(self):
        symbol = "XAUUSD"
        for observed, retrieved, price in (
            ("11:59:00", "11:59:30", "2500"),
            ("12:00:00", "12:00:00", "2501"),
            ("11:59:45", "12:00:01", "2502"),
            ("12:00:01", "12:00:00", "2503"),
        ):
            payload = {"symbol": "XAU", "currency": "USD", "price": price,
                       "updatedAt": f"2025-01-02T{observed}Z"}
            self.collect_at(symbol, payload, f"2025-01-02T{retrieved}.000Z")

        cutoff = datetime.fromisoformat("2025-01-02T07:00:00-05:00")
        with closing(market.connect(self.directory)) as db:
            rows = market.history_as_of(db, symbol, 10, cutoff)
            self.assertEqual([row["value"] for row in rows], ["2501", "2500"])
            self.assertEqual(market.history_as_of(db, symbol, 1, cutoff), rows[:1])

    def test_as_of_preserves_submillisecond_event_and_retrieval_cutoffs(self):
        symbol = "XAUUSD"
        for event, retrieved, price in (
            ("00:00:00.000", "00:00:00.000", "2500"),
            ("00:00:00.000900", "00:00:00.000", "2501"),
            ("00:00:00.000050", "00:00:00.000900", "2502"),
        ):
            payload = {"symbol": "XAU", "currency": "USD", "price": price,
                       "updatedAt": f"2025-01-03T{event}Z"}
            self.collect_at(symbol, payload, f"2025-01-03T{retrieved}Z")

        before = datetime.fromisoformat("2025-01-02T19:00:00.000100-05:00")
        exact = datetime.fromisoformat("2025-01-03T00:00:00.000900Z")
        with closing(market.connect(self.directory)) as db:
            self.assertEqual([r["value"] for r in market.history_as_of(db, symbol, 10, before)], ["2500"])
            rows = market.history_as_of(db, symbol, 10, exact)
            self.assertEqual([r["value"] for r in rows], ["2501", "2502", "2500"])
            self.assertEqual(rows[0]["observedAt"], "2025-01-03T00:00:00.000900Z")
            self.assertEqual(rows[1]["retrievedAt"], "2025-01-03T00:00:00.000900Z")
            self.assertEqual(rows[1]["visibleAt"], "2025-01-03T00:00:00.000900Z")
            self.assertEqual(market.history(db, symbol, 10),
                             [{key: value for key, value in row.items() if key != "visibleAt"} for row in rows])

    def test_delayed_batch_is_ineligible_until_its_post_commit_visibility(self):
        symbol = "XAUUSD"
        retrieved = "2025-01-03T00:00:00.000100Z"
        visible = "2025-01-03T00:00:02.000900Z"
        decision = datetime.fromisoformat("2025-01-02T19:00:02.000899-05:00")
        payload = {"symbol": "XAU", "currency": "USD", "price": "2500", "updatedAt": retrieved}
        responses = {
            symbol: (symbol, retrieved, json.dumps(payload).encode(), market.normalize(symbol, payload), None),
            "EURUSD": ("EURUSD", "2025-01-03T00:00:02.000800Z", b"[]", None, None),
        }
        archive = self.directory / "observations.sqlite"
        with closing(market.connect(self.directory)) as reader:
            self.assertEqual(market.history_as_of(reader, symbol, 1, decision), [])

        def post_commit_clock(tz):
            with closing(sqlite3.connect(archive)) as reader:
                self.assertEqual(reader.execute("SELECT COUNT(*) FROM retrievals").fetchone()[0], 2)
                self.assertEqual(market.history_as_of(reader, symbol, 1, decision), [])
            return datetime.fromisoformat(visible).astimezone(tz)

        with (
            patch.object(market, "retrieve", side_effect=responses.__getitem__),
            patch.object(market, "datetime", wraps=datetime) as clock,
        ):
            clock.now.side_effect = post_commit_clock
            market.collect(tuple(responses), self.directory)
        clock.now.assert_called_once_with(timezone.utc)

        with closing(market.connect(self.directory)) as reader:
            self.assertEqual(market.history_as_of(reader, symbol, 1, decision), [])
            row, = market.history_as_of(reader, symbol, 1, datetime.fromisoformat(visible))
            self.assertEqual((row["value"], row["retrievedAt"], row["visibleAt"]), ("2500", retrieved, visible))

    def test_separate_cutoffs_filter_before_limit_and_vintage_selection(self):
        symbol = "XAUUSD"
        for event, retrieved, visible, price in (
            ("16:00:00.000100", "16:01:00.000", "16:01:01.000", "2500"),
            ("16:03:00.000", "16:04:00.000", "16:04:01.000", "2600"),
            ("16:00:00.000100", "16:04:02.000", "16:05:00.000001", "2501"),
        ):
            payload = {"symbol": "XAU", "currency": "USD", "price": price,
                       "updatedAt": f"2025-01-03T{event}Z"}
            self.collect_at(symbol, payload, f"2025-01-03T{retrieved}Z", f"2025-01-03T{visible}Z")

        decision = "2025-01-03T16:05:00.000000Z"
        feature = "2025-01-03T11:00:00.000100-05:00"
        with closing(market.connect(self.directory)) as db:
            rows = market.history_as_of(db, symbol, 1, datetime.fromisoformat(decision))
            self.assertEqual([row["value"] for row in rows], ["2600"])
            rows = market.history_as_of(
                db, symbol, 1, datetime.fromisoformat("2025-01-03T16:05:00.000001Z"),
                feature_close=datetime.fromisoformat(feature),
            )
            self.assertEqual([row["value"] for row in rows], ["2501"])
            with self.assertRaisesRegex(ValueError, "Feature close"):
                market.history_as_of(db, symbol, 1, datetime.fromisoformat(feature),
                                     feature_close=datetime.fromisoformat(decision))

        cli_args = ["market_data", "--directory", str(self.directory), "history", symbol,
                    "--as-of", decision, "--feature-close", feature, "--limit", "1"]
        with patch("sys.argv", cli_args), redirect_stdout(io.StringIO()) as output:
            self.assertEqual(market.main(), 0)
        self.assertEqual([row["value"] for row in json.loads(output.getvalue())], ["2500"])

    def test_as_of_replays_accepted_payload_with_earlier_reader_clock(self):
        symbol = "XAUUSD"
        payload = {"symbol": "XAU", "currency": "USD", "price": "2500",
                   "updatedAt": "2025-01-03T00:00:00Z"}
        self.assertEqual(self.fetch([symbol], payload)[0]["status"], "saved")
        cutoff = datetime.now(timezone.utc)

        class EarlierClock(datetime):
            @classmethod
            def now(cls, tz=None):
                return datetime(2025, 1, 2, 23, 50, tzinfo=timezone.utc)

        with patch.object(market, "datetime", EarlierClock):
            self.assertEqual(self.fetch([symbol], payload)[0]["status"], "error")
            with closing(market.connect(self.directory)) as db:
                rows = market.history_as_of(db, symbol, 10, cutoff)
                self.assertEqual([r["value"] for r in rows], ["2500"])

    def test_collect_refines_legacy_gold_identity_without_merging_distinct_quotes(self):
        original = {"symbol": "XAU", "currency": "USD", "price": "2500",
                    "updatedAt": "2025-01-03T00:00:00.000900Z"}
        another = dict(original, updatedAt="2025-01-03T00:00:00.000800Z")
        legacy_time = "2025-01-03T00:00:00.000Z"
        with patch.object(market, "normalize", return_value=(legacy_time, legacy_time, "2500")):
            first = self.fetch(["XAUUSD"], original)[0]
        self.assertEqual(first["status"], "saved")
        self.assertEqual(self.fetch(["XAUUSD"], another)[0]["status"], "saved")
        repeat = self.fetch(["XAUUSD"], original)[0]
        self.assertEqual(repeat["status"], "unchanged")

        with closing(market.connect(self.directory)) as db:
            ordinary = market.history(db, "XAUUSD", 10)
            replay = market.history_as_of(db, "XAUUSD", 10, datetime.now(timezone.utc))
            self.assertEqual([record["observedAt"] for record in ordinary],
                             [original["updatedAt"], another["updatedAt"]])
            self.assertEqual(ordinary,
                             [{key: value for key, value in row.items() if key != "visibleAt"} for row in replay])
            stored = db.execute("""
                SELECT o.retrieval_id, s.retrieval_id
                FROM observations o JOIN last_seen s ON s.observation_id = o.id
                WHERE o.observed_at = ?
            """, (original["updatedAt"],)).fetchone()
            self.assertEqual(tuple(stored), (first["retrievalId"], repeat["retrievalId"]))

    def test_legacy_archive_without_visibility_evidence_stays_readable(self):
        rate = {"base": "EUR", "quote": "USD", "rate": "1.23", "date": "2025-01-02"}
        self.fetch(["EURUSD"], rate)
        with closing(market.connect(self.directory)) as db, db:
            db.execute("DROP TABLE retrieval_visibility")
            self.assertEqual(market.history(db, "EURUSD", 1)[0]["value"], "1.23")
        archive = (self.directory / "observations.sqlite").resolve().as_uri() + "?mode=ro"
        cutoff = datetime.now(timezone.utc)
        with closing(sqlite3.connect(archive, uri=True)) as db:
            self.assertEqual(market.history_as_of(db, "EURUSD", 1, cutoff), [])
        with closing(market.connect(self.directory)) as db:
            self.assertEqual(market.history(db, "EURUSD", 1)[0]["value"], "1.23")
            self.assertEqual(market.history_as_of(db, "EURUSD", 1, cutoff), [])
        self.assertEqual(self.fetch(["EURUSD"], rate)[0]["status"], "unchanged")
        with closing(market.connect(self.directory)) as db:
            self.assertEqual([row["value"] for row in market.history_as_of(db, "EURUSD", 1, datetime.now(timezone.utc))],
                             ["1.23"])

    def test_closed_bars_are_idempotent_and_partial_bars_are_skipped(self):
        start = market.boundary_millis("2025-01-01")
        rows = [[start + i * 60000, "2", "3", "1", "2.5", "12", start + (i+1) * 60000 - 1] for i in range(2)]
        with patch.object(market, "urlopen", side_effect=lambda *a, **kw: io.BytesIO(json.dumps(rows).encode())):
            args = ("BTCUSD", "1m", "2025-01-01", "2025-01-01T00:01:30Z", self.directory)
            self.assertEqual(market.ingest_bars(*args)["inserted"], 1)
            self.assertEqual(market.ingest_bars(*args)["inserted"], 0)
        with self.assertRaises(ValueError):
            market.ingest_bars("XAUUSD", *args[1:])
