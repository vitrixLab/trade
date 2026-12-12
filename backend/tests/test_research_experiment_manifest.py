import hashlib
import json
import unittest
from copy import deepcopy
from pathlib import Path

from jsonschema import Draft202012Validator, FormatChecker
from referencing import Registry, Resource

from app.research_manifest import artifact_digest_matches, manifest_consistency_errors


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

    def test_digest_identity_across_inputs_and_outputs(self):
        manifest = deepcopy(self.sample)
        artifact = manifest["datasets"][0]["artifacts"][0]
        artifact["sha256"] = hashlib.sha256(b"fixture").hexdigest().upper()
        self.assertTrue(artifact_digest_matches(artifact, b"fixture"))
        manifest["outputs"] = [dict(artifact, sha256=artifact["sha256"].lower())]
        self.assertEqual(manifest_consistency_errors(manifest), [])
        manifest["outputs"][0]["sha256"] = "0" * 64
        self.assertIn("outputs[0].sha256", manifest_consistency_errors(manifest)[0])

    def test_invalid_windows_return_errors(self):
        for window in (None, {"start": "2026-01-01T23:59:60Z", "end": "2026-01-03T00:00:00Z"},
                       {"start": "2026-01-01T00:00:00", "end": "2026-01-03T00:00:00Z"}):
            manifest = load_json("examples/walk-forward-inputs.manifest.json")
            manifest["splits"][0]["test"] = window
            self.assertTrue(manifest_consistency_errors(manifest))

    def test_schema_and_sample_validate(self):
        Draft202012Validator.check_schema(self.schema)
        for sample in (self.sample, load_json("examples/walk-forward-inputs.manifest.json")):
            with self.subTest(run=sample["run_id"]):
                self.validator.validate(sample)
                self.assertEqual(manifest_consistency_errors(sample), [])

    def test_sample_input_hashes_match_lf_repository_fixtures(self):
        for dataset in self.sample["datasets"]:
            for artifact in dataset["artifacts"]:
                with self.subTest(path=artifact["path"]):
                    # The example pins Git's LF form even in a CRLF checkout.
                    content = (ROOT / artifact["path"]).read_bytes().replace(b"\r\n", b"\n")
                    self.assertEqual(artifact["sha256"], hashlib.sha256(content).hexdigest())

    def test_experiment_identity_and_revision_are_required(self):
        for field in ("schema_version", "experiment_id", "run_id", "code_commit"):
            with self.subTest(missing=field):
                manifest = deepcopy(self.sample)
                del manifest[field]
                self.assertFalse(self.validator.is_valid(manifest))

        for field, value in (
            ("schema_version", "2.0.0"),
            ("experiment_id", " \t"),
            ("run_id", "run 001"),
            ("code_commit", self.sample["code_commit"] + "\n"),
        ):
            with self.subTest(field=field, value=value):
                manifest = deepcopy(self.sample)
                manifest[field] = value
                self.assertFalse(self.validator.is_valid(manifest))

    def test_runner_configuration_is_required(self):
        for section, field in (
            ("strategy", "parameters"),
            ("execution", "settings"),
            ("execution", "random_seed"),
            ("environment", "runtimes"),
            ("environment", "dependencies"),
        ):
            with self.subTest(section=section, missing=field):
                manifest = deepcopy(self.sample)
                del manifest[section][field]
                self.assertFalse(self.validator.is_valid(manifest))

    def test_incomplete_or_malformed_dataset_is_rejected(self):
        cases = [
            ("dataset_id", "\t"),
            ("version", None),
            ("record_url", "relative/path"),
            ("record_url", "https://example.org/source with spaces"),
            ("artifacts", [{"path": "input.json", "sha256": "not-a-sha256"}]),
            ("artifacts", [{"path": "input.json"}]),
            ("artifacts", [{"path": "input.json", "sha256": "a" * 64 + "\n"}]),
            ("published_at", "2026-12-04T01:04:00"),
            ("event_time_cutoff", "2026-12-04T01:04:00"),
            ("availability_cutoff", "2026-13-04T01:04:00Z"),
            ("retrieved_at", "yesterday"),
        ]
        for field, value in cases:
            with self.subTest(field=field, value=value):
                manifest = deepcopy(self.sample)
                manifest["datasets"][0][field] = value
                self.assertFalse(self.validator.is_valid(manifest))

    def test_dataset_can_record_distinct_source_and_retrieval_times(self):
        manifest = deepcopy(self.sample)
        manifest["datasets"][0].update(
            record_url="https://example.org/vintages/snapshot",
            published_at="2026-12-04T01:05:00Z",
            availability_cutoff="2026-12-04T01:06:00Z",
            retrieved_at="2026-12-11T02:00:00Z",
        )
        self.validator.validate(manifest)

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

    def test_planned_run_cannot_claim_execution_or_review(self):
        for field, value in (
            ("started_at", "2026-12-11T02:00:00Z"),
            ("metrics", {"net_pnl_usd": "1.00"}),
            ("outputs", [{"path": "output.json", "sha256": "a" * 64}]),
            ("validation", {"status": "not_reviewed", "reviewer": "reviewer", "evidence": []}),
            ("validation", {"status": "not_reviewed", "reviewer": None, "evidence": ["review.md"]}),
            ("validation", {"status": "passed", "reviewer": "reviewer", "evidence": ["review.md"]}),
        ):
            with self.subTest(field=field, value=value):
                manifest = deepcopy(self.sample)
                manifest[field] = value
                self.assertFalse(self.validator.is_valid(manifest))

    def test_failed_run_can_omit_outputs_but_retained_artifacts_need_hashes(self):
        manifest = deepcopy(self.sample)
        manifest.update(
            status="failed",
            started_at="2026-12-11T02:00:00Z",
            finished_at="2026-12-11T02:00:01Z",
        )
        self.assertFalse(self.validator.is_valid(manifest))

        manifest["outputs"] = []
        self.validator.validate(manifest)

        manifest["outputs"] = [{"path": "error.log", "sha256": "a" * 64}]
        self.validator.validate(manifest)

    def test_reviewed_run_requires_reviewer_and_evidence(self):
        manifest = deepcopy(self.sample)
        manifest.update(
            status="failed",
            started_at="2026-12-11T02:00:00Z",
            finished_at="2026-12-11T02:00:01Z",
            outputs=[],
            validation={"status": "failed", "reviewer": None, "evidence": []},
        )
        self.assertFalse(self.validator.is_valid(manifest))

        manifest["validation"]["reviewer"] = "example-reviewer"
        self.assertFalse(self.validator.is_valid(manifest))

        manifest["validation"]["evidence"] = ["review.md"]
        self.validator.validate(manifest)
