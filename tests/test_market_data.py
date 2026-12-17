import io
import json
import shutil
import sqlite3
import subprocess
import sys
import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing, redirect_stdout
from dataclasses import asdict, replace
from datetime import datetime, timezone
from http.client import IncompleteRead
from pathlib import Path
from threading import Event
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

    def collect_at(self, symbol, payload, retrieved):
        response = (symbol, retrieved, json.dumps(payload).encode(), market.normalize(symbol, payload), None)
        with patch.object(market, "retrieve", return_value=response):
            return market.collect((symbol,), self.directory)

    def read_only(self):
        uri = (self.directory / "observations.sqlite").resolve().as_uri() + "?mode=ro"
        return closing(sqlite3.connect(uri, uri=True))

    def capture_at(self, cutoff):
        with self.read_only() as db, patch.object(market, "datetime", wraps=datetime) as clock:
            clock.now.return_value = datetime.fromisoformat(cutoff)
            return market.capture_replay_decision(db)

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
        with closing(market.connect(self.directory)):
            pass
        early = self.capture_at("2025-01-02T11:59:59.999Z")
        self.collect_at(symbol, snapshots[0][1], snapshots[0][0])
        initial = self.capture_at("2025-01-02T13:09:59.999+01:00")
        self.collect_at(symbol, snapshots[1][1], snapshots[1][0])
        revision = self.capture_at("2025-01-02T12:10:00Z")
        self.collect_at(symbol, snapshots[2][1], snapshots[2][0])
        failed = (symbol, "2025-01-02T12:14:00.000Z", b"invalid", None, "invalid response")
        with patch.object(market, "retrieve", return_value=failed):
            market.collect((symbol,), self.directory)
        after_failure = self.capture_at(failed[1])
        self.collect_at(symbol, snapshots[3][1], snapshots[3][0])
        reversion = self.capture_at(snapshots[3][0])

        with closing(market.connect(self.directory)) as db:
            self.assertEqual(market.history(db, symbol, 1)[0]["value"], "9.99")
            for decision, expected in (
                (early, []),
                (initial, [("1.1", snapshots[0][0])]),
                (revision, [("1.25", snapshots[1][0])]),
                (after_failure, [("1.25", snapshots[1][0])]),
                (reversion, [("1.1", snapshots[3][0])]),
            ):
                with self.subTest(cutoff=decision.decision_at):
                    rows = market.history_as_of(db, symbol, 10, datetime.fromisoformat(decision.decision_at),
                                                decision=decision)
                    self.assertEqual([(row["value"], row["retrievedAt"]) for row in rows], expected)
            with self.assertRaisesRegex(ValueError, "UTC offset"):
                market.history_as_of(db, symbol, 10, datetime(2025, 1, 2, 12), decision=initial)

        saved = self.directory / "decision.json"
        saved.write_text(json.dumps(asdict(revision)), encoding="utf-8")
        cli_args = ["market_data", "--directory", str(self.directory), "history", symbol,
                    "--as-of", "2025-01-02T12:10:00Z", "--decision-snapshot", str(saved), "--limit", "1"]
        with patch("sys.argv", cli_args), redirect_stdout(io.StringIO()) as output:
            self.assertEqual(market.main(), 0)
        self.assertEqual(json.loads(output.getvalue())[0]["value"], "1.25")

    def test_gold_precision_at_utc_rollover_before_limit(self):
        quote = dict(symbol="XAU", currency="USD", price="2500")
        late = dict(quote, updatedAt="2025-01-02T01:00:00.0000001+01:00")
        self.assertEqual(self.fetch(["XAUUSD"], late)[0]["status"], "error")
        with self.assertRaisesRegex(ValueError, "microsecond"):
            market.normalize("XAUUSD", late, validate_future=False)
        cutoff = "2025-01-02T00:00:00.000Z"
        for fraction, price in [("0000000", "2500"), ("000001", "9999")]:
            payload = dict(quote, updatedAt=f"2025-01-01T23:00:00.{fraction}-01:00", price=price)
            self.collect_at("XAUUSD", payload, "2025-01-02T00:00:01.000Z")
        decision = self.capture_at("2025-01-02T00:00:02Z")
        with self.read_only() as db:
            row, = market.history_as_of(db, "XAUUSD", 1, datetime.fromisoformat(decision.decision_at),
                                        decision=decision, feature_close=datetime.fromisoformat(cutoff))
        self.assertEqual((row["observedAt"], row["value"]), (cutoff, "2500"))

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

        cutoff = "2025-01-02T07:00:00-05:00"
        decision = self.capture_at(cutoff)
        with closing(market.connect(self.directory)) as db:
            rows = market.history_as_of(db, symbol, 10, datetime.fromisoformat(cutoff), decision=decision)
            self.assertEqual([row["value"] for row in rows], ["2501", "2500"])
            self.assertEqual(market.history_as_of(db, symbol, 1, datetime.fromisoformat(cutoff),
                                                  decision=decision), rows[:1])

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

        before = "2025-01-02T19:00:00.000100-05:00"
        exact = "2025-01-03T00:00:00.000900Z"
        early_pin, exact_pin = (self.capture_at(cutoff) for cutoff in (before, exact))
        with closing(market.connect(self.directory)) as db:
            early = market.history_as_of(db, symbol, 10, datetime.fromisoformat(before), decision=early_pin)
            self.assertEqual([r["value"] for r in early], ["2500"])
            rows = market.history_as_of(db, symbol, 10, datetime.fromisoformat(exact), decision=exact_pin)
            self.assertEqual([r["value"] for r in rows], ["2501", "2502", "2500"])
            self.assertEqual(rows[0]["observedAt"], "2025-01-03T00:00:00.000900Z")
            self.assertEqual(rows[1]["retrievedAt"], "2025-01-03T00:00:00.000900Z")
            self.assertEqual(rows[1]["visibleBy"], exact)
            self.assertEqual(market.history(db, symbol, 10),
                             [{key: value for key, value in row.items() if key != "visibleBy"} for row in rows])

    def test_uncommitted_marker_cannot_change_replay_for_a_captured_decision(self):
        symbol = "XAUUSD"
        first = {"symbol": "XAU", "currency": "USD", "price": "2500",
                 "updatedAt": "2025-01-03T00:00:00.000100Z"}
        self.collect_at(symbol, first, "2025-01-03T00:00:00.000200Z")
        late = dict(first, price="2600")
        response = (symbol, "2025-01-03T00:00:00.000300Z", json.dumps(late).encode(),
                    market.normalize(symbol, late), None)
        marker_inserted = Event()
        allow_commit = Event()

        class PausedWriter(sqlite3.Connection):
            def executemany(writer, sql, parameters):
                cursor = super().executemany(sql, parameters)
                if "INSERT INTO replay_publications" in sql:
                    if not writer.in_transaction:
                        raise AssertionError("The marker must still be uncommitted")
                    with self.assertRaisesRegex(ValueError, "active transaction"):
                        market.capture_replay_decision(writer)
                    marker_inserted.set()
                    if not allow_commit.wait(timeout=10):
                        raise TimeoutError("The replay reader did not release the marker transaction")
                return cursor

        def writer_connection(directory):
            db = sqlite3.connect(directory / "observations.sqlite", factory=PausedWriter)
            db.row_factory = sqlite3.Row
            return db

        with (
            patch.object(market, "retrieve", return_value=response),
            patch.object(market, "connect", side_effect=writer_connection),
            ThreadPoolExecutor(max_workers=1) as pool,
        ):
            writer = pool.submit(market.collect, (symbol,), self.directory)
            try:
                self.assertTrue(marker_inserted.wait(timeout=10))
                with self.read_only() as reader:
                    self.assertEqual(reader.execute("SELECT COUNT(*) FROM retrievals").fetchone()[0], 2)
                    decision = market.capture_replay_decision(reader)
                    cutoff = datetime.fromisoformat(decision.decision_at)
                    with self.assertRaisesRegex(ValueError, "original decision snapshot"):
                        market.history_as_of(reader, symbol, 1, cutoff)
                    before = market.history_as_of(reader, symbol, 1, cutoff, decision=decision)
            finally:
                allow_commit.set()
            writer.result(timeout=10)

        with self.read_only() as reader:
            self.assertEqual(reader.execute("SELECT COUNT(*) FROM replay_publications").fetchone()[0], 2)
            after = market.history_as_of(reader, symbol, 1, cutoff, decision=decision)
            later = market.capture_replay_decision(reader)
            next_result = market.history_as_of(reader, symbol, 1, datetime.fromisoformat(later.decision_at),
                                               decision=later)
        self.assertEqual([row["value"] for row in before], ["2500"])
        self.assertEqual(after, before)
        self.assertEqual([row["value"] for row in next_result], ["2600"])

    def test_replay_rejects_edited_snapshot_fields_in_api_and_cli(self):
        symbol = "XAUUSD"
        observed = "2025-01-03T00:00:00.000100Z"
        payload = {"symbol": "XAU", "currency": "USD", "price": "2500", "updatedAt": observed}
        self.collect_at(symbol, payload, "2025-01-03T00:00:00.000200Z")
        original = self.capture_at("2025-01-03T00:00:01.000100Z")
        self.collect_at(symbol, dict(payload, price="2600"), "2025-01-03T00:00:00.000300Z")
        fresh = self.capture_at("2025-01-03T00:00:01.000200Z")
        self.assertEqual((original.publication_id, fresh.publication_id), (1, 2))
        self.assertNotEqual(original.snapshot_id, fresh.snapshot_id)

        exported = self.directory / "decision.json"

        def run_cli(decision, cutoff):
            exported.write_text(json.dumps(asdict(decision)), encoding="utf-8")
            return subprocess.run(
                [sys.executable, "-m", "backend.app.market_data", "--directory", str(self.directory),
                 "history", symbol, "--as-of", cutoff, "--decision-snapshot", str(exported), "--limit", "1"],
                cwd=Path(__file__).resolve().parents[1], capture_output=True, text=True, timeout=10,
            )

        for decision, price in ((original, "2500"), (fresh, "2600")):
            result = run_cli(decision, decision.decision_at)
            self.assertEqual(result.returncode, 0, result.stderr)
            self.assertEqual([row["value"] for row in json.loads(result.stdout)], [price])

        for field, value, message in (
            ("publication_id", fresh.publication_id, "does not match"),
            ("publication_id", True, "Invalid decision snapshot fields"),
            ("decision_at", fresh.decision_at, "does not match"),
            ("archive_id", "different-archive", "does not match"),
            ("prefix_sha256", fresh.prefix_sha256, "does not match"),
            ("snapshot_id", fresh.snapshot_id, "does not match"),
            ("snapshot_id", "unknown-snapshot", "No capture receipt"),
        ):
            with self.subTest(field=field, value=value):
                changed = replace(original, **{field: value})
                # Supplying a matching --as-of still cannot legitimize an edited time.
                cutoff = changed.decision_at
                with self.read_only() as reader, self.assertRaisesRegex(ValueError, message):
                    market.history_as_of(reader, symbol, 1, datetime.fromisoformat(cutoff), decision=changed)
                result = run_cli(changed, cutoff)
                self.assertEqual(result.returncode, 2, result.stderr)
                self.assertIn(message, result.stderr)
                self.assertEqual(result.stdout, "")

        # A legacy export cannot be upgraded by borrowing an untrusted local digest.
        legacy = asdict(original)
        del legacy["prefix_sha256"]
        exported.write_text(json.dumps(legacy), encoding="utf-8")
        result = subprocess.run(
            [sys.executable, "-m", "backend.app.market_data", "--directory", str(self.directory),
             "history", symbol, "--as-of", original.decision_at, "--decision-snapshot", str(exported)],
            cwd=Path(__file__).resolve().parents[1], capture_output=True, text=True, timeout=10,
        )
        self.assertEqual(result.returncode, 2)
        self.assertIn("prefix_sha256", result.stderr)
        self.assertEqual(result.stdout, "")

        # A JSON export cannot replace the corresponding archive-owned receipt.
        receipts = self.directory / "observations.decisions.sqlite"
        receipts.rename(self.directory / "saved-receipts.sqlite")
        result = run_cli(original, original.decision_at)
        self.assertEqual(result.returncode, 2, result.stderr)
        self.assertIn("receipt store is unavailable", result.stderr)

    def test_replay_verifies_copied_and_relocated_archive_prefixes(self):
        symbol = "XAUUSD"
        quote = {"symbol": "XAU", "currency": "USD", "price": "2600",
                 "updatedAt": "2025-01-03T00:00:00.000100Z"}
        self.collect_at(symbol, quote, "2025-01-03T00:00:00.000200Z")
        original = self.capture_at("2025-01-03T00:00:01.000100Z")

        def copy_archive(name):
            target = self.directory / name
            target.mkdir()
            for filename in ("observations.sqlite", "observations.decisions.sqlite"):
                shutil.copy2(self.directory / filename, target / filename)
            return target

        def replay(directory, decision=original):
            uri = (directory / "observations.sqlite").resolve().as_uri() + "?mode=ro"
            with closing(sqlite3.connect(uri, uri=True)) as reader:
                return market.history_as_of(reader, symbol, 1, datetime.fromisoformat(decision.decision_at),
                                            decision=decision)

        expected = replay(self.directory)
        self.assertEqual([row["value"] for row in expected], ["2600"])
        unchanged = copy_archive("unchanged")
        self.assertEqual(replay(unchanged), expected)
        relocated = self.directory / "relocated"
        unchanged.rename(relocated)
        self.assertEqual(replay(relocated), expected)

        fork = copy_archive("fork")
        with closing(sqlite3.connect(fork / "observations.sqlite")) as db, db:
            db.execute("UPDATE retrievals SET payload = ? WHERE id = 1",
                       (json.dumps(dict(quote, price="2900")).encode(),))
            self.assertEqual(market.replay_frontier(db), (original.archive_id, original.publication_id))
        with self.assertRaisesRegex(ValueError, "publication prefix does not match"):
            replay(fork)
        fork_uri = (fork / "observations.sqlite").resolve().as_uri() + "?mode=ro"
        with closing(sqlite3.connect(fork_uri, uri=True)) as reader:
            with self.assertRaisesRegex(ValueError, "publication prefix does not match"):
                market.history_as_of(reader, "EURUSD", 1, datetime.fromisoformat(original.decision_at),
                                     decision=original)

        exported = self.directory / "decision.json"
        exported.write_text(json.dumps(asdict(original)), encoding="utf-8")
        result = subprocess.run(
            [sys.executable, "-m", "backend.app.market_data", "--directory", str(fork),
             "history", symbol, "--as-of", original.decision_at, "--decision-snapshot", str(exported)],
            cwd=Path(__file__).resolve().parents[1], capture_output=True, text=True, timeout=10,
        )
        self.assertEqual(result.returncode, 2, result.stderr)
        self.assertIn("publication prefix does not match", result.stderr)
        self.assertEqual(result.stdout, "")

        # Even rewriting both local databases cannot alter a separately held decision.
        with closing(sqlite3.connect(fork / "observations.sqlite")) as db:
            forged = market._publication_prefix_sha256(db, original.publication_id)
        self.assertNotEqual(forged, original.prefix_sha256)
        with closing(sqlite3.connect(fork / "observations.decisions.sqlite")) as receipts, receipts:
            receipts.execute("UPDATE decision_prefixes SET sha256 = ?", (forged,))
        with self.assertRaisesRegex(ValueError, "Receipt prefix does not match"):
            replay(fork)

        # This response is timestamped before the old cutoff but published later.
        self.collect_at(symbol, dict(quote, price="2700"), "2025-01-03T00:00:00.000300Z")
        latest = self.capture_at("2025-01-03T00:00:01.000200Z")
        self.assertEqual(replay(self.directory), expected)
        self.assertEqual(replay(relocated), expected)
        self.assertEqual([row["value"] for row in replay(self.directory, latest)], ["2700"])

    def test_old_receipt_without_archive_prefix_digest_fails_closed(self):
        quote = {"base": "EUR", "quote": "USD", "date": "2025-01-02", "rate": "1.23"}
        self.collect_at("EURUSD", quote, "2025-01-03T00:00:00.000Z")
        old = self.capture_at("2025-01-03T00:00:01.000Z")
        receipt_path = self.directory / "observations.decisions.sqlite"
        with closing(sqlite3.connect(receipt_path)) as receipts, receipts:
            receipts.execute("DROP TABLE decision_prefixes")

        with self.read_only() as reader, self.assertRaisesRegex(ValueError, "no archive prefix digest"):
            market.history_as_of(reader, "EURUSD", 1, datetime.fromisoformat(old.decision_at), decision=old)
        verified = self.capture_at("2025-01-03T00:00:02.000Z")
        with self.read_only() as reader:
            with self.assertRaisesRegex(ValueError, "no archive prefix digest"):
                market.history_as_of(reader, "EURUSD", 1, datetime.fromisoformat(old.decision_at), decision=old)
            rows = market.history_as_of(reader, "EURUSD", 1, datetime.fromisoformat(verified.decision_at),
                                        decision=verified)
        self.assertEqual([row["value"] for row in rows], ["1.23"])

    def test_separate_cutoffs_filter_before_limit_and_vintage_selection(self):
        symbol = "XAUUSD"
        for event, retrieved, price in (
            ("16:00:00.000100", "16:01:00.000", "2500"),
            ("16:03:00.000", "16:04:00.000", "2600"),
        ):
            payload = {"symbol": "XAU", "currency": "USD", "price": price,
                       "updatedAt": f"2025-01-03T{event}Z"}
            self.collect_at(symbol, payload, f"2025-01-03T{retrieved}Z")

        cutoff = "2025-01-03T16:05:00Z"
        decision = self.capture_at(cutoff)
        revision = dict(payload, price="2501", updatedAt="2025-01-03T16:00:00.000100Z")
        self.collect_at(symbol, revision, "2025-01-03T16:04:02.000Z")
        later = self.capture_at("2025-01-03T16:05:00.000001Z")
        feature = "2025-01-03T11:00:00.000100-05:00"
        with closing(market.connect(self.directory)) as db:
            rows = market.history_as_of(db, symbol, 1, datetime.fromisoformat(cutoff), decision=decision)
            self.assertEqual([row["value"] for row in rows], ["2600"])
            rows = market.history_as_of(
                db, symbol, 1, datetime.fromisoformat(later.decision_at),
                decision=later, feature_close=datetime.fromisoformat(feature),
            )
            self.assertEqual([row["value"] for row in rows], ["2501"])
            with self.assertRaisesRegex(ValueError, "Feature close"):
                market.history_as_of(db, symbol, 1, datetime.fromisoformat(feature),
                                     decision=decision, feature_close=datetime.fromisoformat(cutoff))
            with self.assertRaisesRegex(ValueError, "must match"):
                market.history_as_of(db, symbol, 1, datetime.fromisoformat(cutoff), decision=later)

        saved = self.directory / "decision.json"
        saved.write_text(json.dumps(asdict(decision)), encoding="utf-8")
        cli_args = ["market_data", "--directory", str(self.directory), "history", symbol,
                    "--as-of", cutoff, "--decision-snapshot", str(saved), "--feature-close", feature, "--limit", "1"]
        with patch("sys.argv", cli_args), redirect_stdout(io.StringIO()) as output:
            self.assertEqual(market.main(), 0)
        self.assertEqual([row["value"] for row in json.loads(output.getvalue())], ["2500"])

    def test_as_of_replays_accepted_payload_with_earlier_reader_clock(self):
        symbol = "XAUUSD"
        payload = {"symbol": "XAU", "currency": "USD", "price": "2500",
                   "updatedAt": "2025-01-03T00:00:00Z"}
        self.assertEqual(self.fetch([symbol], payload)[0]["status"], "saved")
        with self.read_only() as db:
            decision = market.capture_replay_decision(db)

        class EarlierClock(datetime):
            @classmethod
            def now(cls, tz=None):
                return datetime(2025, 1, 2, 23, 50, tzinfo=timezone.utc)

        with patch.object(market, "datetime", EarlierClock):
            self.assertEqual(self.fetch([symbol], payload)[0]["status"], "error")
            with closing(market.connect(self.directory)) as db:
                rows = market.history_as_of(db, symbol, 10, datetime.fromisoformat(decision.decision_at),
                                            decision=decision)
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
            decision = market.capture_replay_decision(db)
            replay = market.history_as_of(db, "XAUUSD", 10, datetime.fromisoformat(decision.decision_at),
                                          decision=decision)
            self.assertEqual([record["observedAt"] for record in ordinary],
                             [original["updatedAt"], another["updatedAt"]])
            self.assertEqual(ordinary,
                             [{key: value for key, value in row.items() if key != "visibleBy"} for row in replay])
            stored = db.execute("""
                SELECT o.retrieval_id, s.retrieval_id
                FROM observations o JOIN last_seen s ON s.observation_id = o.id
                WHERE o.observed_at = ?
            """, (original["updatedAt"],)).fetchone()
            self.assertEqual(tuple(stored), (first["retrievalId"], repeat["retrievalId"]))

    def test_unrepresentable_legacy_gold_does_not_abort_collection(self):
        old = {"symbol": "XAU", "currency": "USD", "price": "2500",
               "updatedAt": "2025-01-03T00:00:00.0008001Z"}
        legacy = "2025-01-03T00:00:00.000Z"
        with patch.object(market, "normalize", return_value=(legacy, legacy, "2500")):
            self.fetch(["XAUUSD"], old)
        gold = dict(old, updatedAt="2025-01-03T00:00:00.000800Z")
        rate = {"base": "EUR", "quote": "USD", "rate": 1.23, "date": "2025-01-02"}

        def respond(request, **kwargs):
            data = gold if request.full_url == market.FEEDS["XAUUSD"][3] else rate
            return io.BytesIO(json.dumps(data).encode())

        with patch.object(market, "urlopen", side_effect=respond):
            for status in ("saved", "unchanged"):
                batch = market.collect(["XAUUSD", "EURUSD"], self.directory)
                self.assertEqual([row["status"] for row in batch], [status, status])
        with self.read_only() as db:
            self.assertEqual(db.execute("SELECT COUNT(*) FROM replay_publications").fetchone()[0], 5)
            self.assertEqual(db.execute("SELECT COUNT(*) FROM observations").fetchone()[0], 3)
            row = db.execute("SELECT observed_at, payload FROM observations o JOIN retrievals r "
                             "ON r.id=o.retrieval_id WHERE r.id=1").fetchone()
            self.assertEqual((row[0], json.loads(row[1])), (legacy, old))

    def test_incomplete_read_is_isolated_to_one_feed(self):
        def respond(request, **kwargs):
            if request.full_url == market.FEEDS["XAUUSD"][3]:
                raise IncompleteRead(b"partial")
            return io.BytesIO(b'{"base":"EUR","quote":"USD","rate":1.23,"date":"2025-01-02"}')

        with patch.object(market, "urlopen", side_effect=respond):
            gold, eur = market.collect(["XAUUSD", "EURUSD"], self.directory)
        self.assertEqual((gold["status"], eur["status"]), ("error", "saved"))
        with self.read_only() as db:
            self.assertEqual(db.execute("SELECT symbol FROM observations").fetchall(), [("EURUSD",)])

    def test_legacy_archive_without_visibility_evidence_stays_readable(self):
        rate = {"base": "EUR", "quote": "USD", "rate": "1.23", "date": "2025-01-02"}
        self.fetch(["EURUSD"], rate)
        with closing(market.connect(self.directory)) as db, db:
            db.execute("DROP TABLE replay_publications")
            db.execute("DROP TABLE replay_archive")
            db.execute("CREATE TABLE retrieval_visibility (retrieval_id INTEGER PRIMARY KEY, visible_at TEXT)")
            db.execute("INSERT INTO retrieval_visibility VALUES (1, '2025-01-02T16:00:00.000Z')")
            self.assertEqual(market.history(db, "EURUSD", 1)[0]["value"], "1.23")
        with self.read_only() as db, self.assertRaisesRegex(ValueError, "no replay publication log"):
            market.capture_replay_decision(db)
        with closing(market.connect(self.directory)) as db:
            self.assertEqual(market.history(db, "EURUSD", 1)[0]["value"], "1.23")
            before = market.capture_replay_decision(db)
            self.assertEqual(market.history_as_of(db, "EURUSD", 1, datetime.fromisoformat(before.decision_at),
                                                  decision=before), [])
        self.assertEqual(self.fetch(["EURUSD"], rate)[0]["status"], "unchanged")
        cli_args = ["market_data", "--directory", str(self.directory), "capture-decision"]
        with patch("sys.argv", cli_args), redirect_stdout(io.StringIO()) as output:
            self.assertEqual(market.main(), 0)
        after = market.ReplayDecision(**json.loads(output.getvalue()))
        with self.read_only() as db:
            rows = market.history_as_of(db, "EURUSD", 1, datetime.fromisoformat(after.decision_at), decision=after)
            self.assertEqual([row["value"] for row in rows], ["1.23"])

    def test_candles_reject_lossy_boundaries_and_malformed_rows(self):
        with self.assertRaisesRegex(ValueError, "milliseconds"):
            market.boundary_millis("2025-01-01T00:00:00.000001Z")
        start = market.boundary_millis("2025-01-01")
        for row in ([], [start, "2", "3", "NaN", "2.5", "12", start + 59999]):
            with patch.object(market, "urlopen", return_value=io.BytesIO(json.dumps([row]).encode())):
                with self.assertRaises(ValueError):
                    market.ingest_bars("BTCUSD", "1m", "2025-01-01", "2025-01-02", self.directory)

    def test_closed_bars_are_idempotent_and_partial_bars_are_skipped(self):
        start = market.boundary_millis("2025-01-01")
        rows = [[start + i * 60000, "2", "3", "1", "2.5", "12", start + (i+1) * 60000 - 1] for i in range(2)]
        with patch.object(market, "urlopen", side_effect=lambda *a, **kw: io.BytesIO(json.dumps(rows).encode())):
            args = ("BTCUSD", "1m", "2025-01-01", "2025-01-01T00:01:30Z", self.directory)
            self.assertEqual(market.ingest_bars(*args)["inserted"], 1)
            self.assertEqual(market.ingest_bars(*args)["inserted"], 0)
        with self.assertRaises(ValueError):
            market.ingest_bars("XAUUSD", *args[1:])
