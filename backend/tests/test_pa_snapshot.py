import io
import json
import tempfile
import unittest
from contextlib import redirect_stderr, redirect_stdout
from pathlib import Path
from unittest.mock import patch

from app import market_data
from pa_snapshot import main, summarize


class SnapshotTests(unittest.TestCase):
    def test_publisher_retains_latest_provider_date_and_normalizes_offsets(self):
        with tempfile.TemporaryDirectory() as tmp:
            for i, (day, status) in enumerate([
                ("04", "saved"), ("03", "saved"), ("03", "unchanged"),
                (None, "empty"), (None, "error"),
            ]):
                stamp = f"2026-12-05T12:0{i}:00.000Z"
                date = "2026-12-" + day if day else None
                obs = (date, date, "1.10") if date else None
                result = ("EURUSD", stamp, b"[]", obs, "mock" if i == 4 else None)
                with patch.object(market_data, "retrieve", return_value=result):
                    market_data.collect(["EURUSD"], Path(tmp))
                doc = market_data.read_snapshot(Path(tmp))
                row = next(x for x in doc["series"] if x["symbol"] == "EURUSD")
                self.assertEqual(row["lastAttempt"]["status"], status)
                self.assertEqual(row["observation"]["retrievedAt"], "2026-12-05T12:00:00.000Z")
                summarize(doc)
                row["observation"]["retrievedAt"] = "2026-12-05T13:00:00+01:00"
                summarize(doc)
                for bad in (None, "2026-12-04", "2026-12-04T12:00:00", "2026-12-05T12:09:00Z"):
                    with self.subTest(status=status, bad=bad), self.assertRaises(ValueError):
                        row["observation"]["retrievedAt"] = bad
                        summarize(doc)
                del row["observation"]["retrievedAt"]
                with self.assertRaises(ValueError):
                    summarize(doc)
                row["observation"]["retrievedAt"] = stamp
                row["lastAttempt"] = None
                with self.assertRaises(ValueError):
                    summarize(doc)

    def test_attempt_and_observation_contract(self):
        stamp = "2026-12-05T12:00:00Z"
        row = {"symbol": "BTCUSD"}
        doc = {"currency": "USD", "series": [row]}
        for status in ("saved", "unchanged", "error", "empty"):
            row["lastAttempt"] = {"status": status}
            with self.assertRaises(ValueError):
                summarize(doc)
            row["lastAttempt"]["retrievedAt"] = stamp
            if status in ("error", "empty"):
                summarize(doc)
            else:
                with self.assertRaises(ValueError):
                    summarize(doc)
        row["observation"] = {"retrievedAt": stamp, "observedAt": "2026-12-04"}
        with self.assertRaises(ValueError):
            summarize(doc)
        row["symbol"] = "EURUSD"
        for bad in ("9999-12-31", "2026-02-30", None):
            row["observation"]["observedAt"] = bad
            with self.assertRaises(ValueError):
                summarize(doc)

    def test_console_states_and_redaction(self):
        rows = [{"symbol": "BTCUSD"}, {"symbol": "ETHUSD", "minuteBaseline": None},
                {"symbol": "EURUSD", "minuteBaseline": "1.10"}]
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "latest.json"
            data = json.dumps({"currency": "USD", "series": rows})
            path.write_text(data)
            out = io.StringIO()
            with redirect_stdout(out), redirect_stderr(out):
                self.assertEqual(main([str(path)]), 0)
                self.assertEqual(path.read_text(), data)
                for state in ("absent", "present-null", "populated"):
                    self.assertIn(state + " 1", out.getvalue())
                for bad in ("private-value", data.replace("ETHUSD", "BTCUSD")):
                    path.write_text(bad)
                    self.assertEqual(main([str(path)]), 1)
            self.assertNotIn("private-value", out.getvalue())
