from copy import deepcopy
import hashlib
import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest

from backend.app.walk_forward_inputs import evaluate, instant


ROOT = Path(__file__).resolve().parents[1]
FIXTURE = ROOT / "examples" / "walk-forward-inputs.sample.json"


class WalkForwardInputsTest(unittest.TestCase):
    def setUp(self):
        self.fixture = json.loads(FIXTURE.read_text(encoding="utf-8"))

    def test_revisions_and_membership_are_as_of_each_decision(self):
        early_fold, late_fold = evaluate(self.fixture)["folds"]
        early, = early_fold["test"]
        late, = late_fold["test"]
        self.assertEqual(early["decision_at"], "2025-01-04T16:05:00Z")
        self.assertEqual(late["decision_at"], "2025-01-05T16:05:00Z")
        self.assertEqual(list(early["histories"]), ["SYNTH-A", "SYNTH-B"])
        self.assertEqual(list(late["histories"]), ["SYNTH-A"])
        self.assertEqual([row["close"] for row in early["histories"]["SYNTH-A"]], ["100", "101"])
        self.assertEqual([row["close"] for row in late["histories"]["SYNTH-A"]], ["105", "101", "102", "103"])
        self.assertEqual(late["histories"]["SYNTH-A"][0]["available_at"], late["decision_at"])
        self.assertEqual(early["missing_expected_close"], ["SYNTH-A"])
        self.assertEqual(late["missing_expected_close"], [])
        self.assertEqual(early_fold["train"], ["2025-01-02T16:05:00Z"])
        self.assertEqual(len(late_fold["train"]), 2)
        self.assertEqual(late_fold["validation"], [early["decision_at"]])

    def test_visibility_precision_across_midnight(self):
        cutoff = instant("2025-01-05T16:05:00Z")
        self.assertEqual(instant("2025-01-05t16:05:00z"), cutoff)
        self.assertEqual(instant("2025-01-06T00:05:00.0000000+08:00"), cutoff)
        self.assertGreater(instant("2025-01-06T00:05:00.000001+08:00"), cutoff)
        row = next(r for r in self.fixture["observations"] if r["close"] == "105")
        row["available_at"] = "2025-01-06T00:05:00.0000001+08:00"
        with self.assertRaisesRegex(ValueError, "microsecond"):
            evaluate(self.fixture)

    def test_future_editions_do_not_change_the_earlier_test(self):
        full = evaluate(self.fixture)
        truncated = deepcopy(self.fixture)
        cutoff = instant(full["folds"][0]["test"][0]["decision_at"])
        for field in ("observations", "eligibility"):
            truncated[field] = [row for row in truncated[field] if instant(row["available_at"]) <= cutoff]
        truncated["splits"] = truncated["splits"][:1]
        self.assertEqual(evaluate(truncated)["folds"][0], full["folds"][0])

        for field in ("observations", "eligibility"):
            self.fixture[field].reverse()
        self.assertEqual(evaluate(self.fixture), full)

    def test_duplicate_editions_and_impossible_availability_are_rejected(self):
        for field, time in (("observations", "observed_at"), ("eligibility", "effective_at")):
            with self.subTest(field=field):
                fixture = deepcopy(self.fixture)
                duplicate = dict(fixture[field][0])
                duplicate[time] = duplicate[time].replace("Z", "+00:00")
                fixture[field].append(duplicate)
                with self.assertRaisesRegex(ValueError, "Duplicate"):
                    evaluate(fixture)

        self.fixture["observations"][0]["available_at"] = "2025-01-02T15:59:59Z"
        with self.assertRaisesRegex(ValueError, "before it was observed"):
            evaluate(self.fixture)

    def test_fold_boundaries_are_half_open_and_disjoint(self):
        fold = self.fixture["splits"][0]
        fold["validation"]["end"] = "2025-01-04T16:05:00Z"
        fold["test"]["start"] = "2025-01-04T16:05:00Z"
        self.assertEqual(evaluate(self.fixture)["folds"][0]["validation"], ["2025-01-03T16:05:00Z"])

        fold["test"]["start"] = "2025-01-04T16:04:59Z"
        with self.assertRaisesRegex(ValueError, "overlaps or precedes the preceding phase"):
            evaluate(self.fixture)

    def test_overlapping_test_folds_are_rejected(self):
        self.fixture["splits"][0]["test"]["end"] = "2025-01-05T00:00:01Z"
        with self.assertRaisesRegex(ValueError, "overlaps the preceding test window"):
            evaluate(self.fixture)

    def test_cli_rejects_duplicate_test_windows_before_output(self):
        self.fixture["splits"][1] = deepcopy(self.fixture["splits"][0])
        with TemporaryDirectory() as tmp:
            path = Path(tmp) / "duplicate.json"
            path.write_text(json.dumps(self.fixture), encoding="utf-8")
            result = subprocess.run(
                [sys.executable, "-m", "backend.app.walk_forward_inputs", str(path)],
                cwd=ROOT, capture_output=True, text=True,
            )
        self.assertEqual(result.returncode, 2)
        self.assertEqual(result.stdout, "")
        self.assertIn("overlaps the preceding test window", result.stderr)

    def test_cli_stdout_matches_the_manifest_and_archived_result(self):
        manifest = json.loads((ROOT / "examples/walk-forward-inputs.manifest.json").read_text(encoding="utf-8"))
        command = ["-m", "backend.app.walk_forward_inputs", "examples/walk-forward-inputs.sample.json"]
        self.assertEqual(manifest["execution"]["command"], ["python", *command])
        self.assertEqual(manifest["splits"], self.fixture["splits"])
        source, = manifest["datasets"][0]["artifacts"]
        # Git stores the example files with LF line endings.
        fixture_bytes = FIXTURE.read_bytes().replace(b"\r\n", b"\n")
        self.assertEqual(hashlib.sha256(fixture_bytes).hexdigest(), source["sha256"])
        result = subprocess.check_output([sys.executable, *command], cwd=ROOT)
        artifact, = manifest["outputs"]
        self.assertEqual(hashlib.sha256(result).hexdigest(), artifact["sha256"])
        archived = (ROOT / artifact["path"]).read_bytes().replace(b"\r\n", b"\n")
        self.assertEqual(result, archived)
