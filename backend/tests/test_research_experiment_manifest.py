import hashlib
import json
import unittest
from copy import deepcopy
from pathlib import Path

from jsonschema import Draft202012Validator, FormatChecker
from referencing import Registry, Resource


ROOT = Path(__file__).resolve().parents[2]


def load_json(path):
    return json.loads((ROOT / path).read_text(encoding="utf-8"))


class ResearchExperimentManifestTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.schema = load_json("schemas/research-experiment.schema.json")
        common = load_json("schemas/common.schema.json")
        registry = Registry().with_resource(common["$id"], Resource.from_contents(common))
        cls.validator = Draft202012Validator(
            cls.schema, registry=registry, format_checker=FormatChecker()
        )
        cls.sample = load_json("examples/research-experiment.sample.json")

    def test_schema_and_sample_validate(self):
        Draft202012Validator.check_schema(self.schema)
        self.validator.validate(self.sample)

    def test_sample_input_hashes_match_repository_fixtures(self):
        for dataset in self.sample["datasets"]:
            for artifact in dataset["artifacts"]:
                with self.subTest(path=artifact["path"]):
                    # The example pins Git's LF form even in a CRLF checkout.
                    content = (ROOT / artifact["path"]).read_bytes().replace(b"\r\n", b"\n")
                    self.assertEqual(artifact["sha256"], hashlib.sha256(content).hexdigest())

    def test_incomplete_or_malformed_dataset_is_rejected(self):
        cases = [
            ("version", None),
            ("artifacts", [{"path": "input.json", "sha256": "not-a-sha256"}]),
            ("artifacts", [{"path": "input.json"}]),
            ("event_time_cutoff", "2026-12-04T01:04:00"),
            ("availability_cutoff", "2026-13-04T01:04:00Z"),
            ("retrieved_at", "yesterday"),
        ]
        for field, value in cases:
            with self.subTest(field=field, value=value):
                manifest = deepcopy(self.sample)
                manifest["datasets"][0][field] = value
                self.assertFalse(self.validator.is_valid(manifest))

    def test_fold_requires_timestamp_boundaries(self):
        manifest = deepcopy(self.sample)
        manifest["splits"] = [{
            "train": {"start": "2026-01-01T00:00:00Z", "end": "2026-02-01T00:00:00Z"},
            "validation": None,
            "test": {"start": "2026-02-01T00:00:00Z", "end": "2026-03-01T00:00:00Z"},
        }]
        self.validator.validate(manifest)

        del manifest["splits"][0]["test"]["end"]
        self.assertFalse(self.validator.is_valid(manifest))

    def test_success_requires_execution_timestamps_and_hashed_output(self):
        manifest = deepcopy(self.sample)
        manifest["status"] = "succeeded"
        self.assertFalse(self.validator.is_valid(manifest))

        manifest["started_at"] = "2026-12-11T02:00:00Z"
        manifest["finished_at"] = "2026-12-11T02:00:01Z"
        self.assertFalse(self.validator.is_valid(manifest))

        manifest["outputs"][0]["sha256"] = hashlib.sha256(b"test output").hexdigest()
        self.validator.validate(manifest)

    def test_planned_run_cannot_claim_metrics_or_review(self):
        manifest = deepcopy(self.sample)
        manifest["metrics"]["net_pnl_usd"] = "1.00"
        self.assertFalse(self.validator.is_valid(manifest))

        manifest["metrics"] = {}
        manifest["validation"] = {
            "status": "passed",
            "reviewer": "example-reviewer",
            "evidence": ["review.md"],
        }
        self.assertFalse(self.validator.is_valid(manifest))

    def test_reviewed_run_requires_reviewer_and_evidence(self):
        manifest = deepcopy(self.sample)
        manifest.update(
            status="failed",
            started_at="2026-12-11T02:00:00Z",
            finished_at="2026-12-11T02:00:01Z",
            validation={"status": "failed", "reviewer": None, "evidence": []},
        )
        self.assertFalse(self.validator.is_valid(manifest))

        manifest["validation"]["reviewer"] = "example-reviewer"
        self.assertFalse(self.validator.is_valid(manifest))

        manifest["validation"]["evidence"] = ["review.md"]
        self.validator.validate(manifest)
