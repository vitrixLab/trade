import unittest
from copy import deepcopy

from app.research_manifest import (
    artifact_digest_matches,
    build_research_manifest_validator,
    manifest_consistency_errors,
)
from test_research_experiment_manifest import load_json


def window(start, end):
    return {"start": start, "end": end}


class ResearchManifestAdversarialTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        schema = load_json("schemas/research-experiment.schema.json")
        common = load_json("schemas/common.schema.json")
        cls.validator = build_research_manifest_validator(schema, common)
        cls.sample = load_json("examples/research-experiment.sample.json")

    def assert_schema_error(self, manifest, path, rule):
        errors = [(list(error.path), error.validator) for error in self.validator.iter_errors(manifest)]
        self.assertIn((path, rule), errors)

    def assert_consistency_errors(self, manifest, *expected):
        self.validator.validate(manifest)
        self.assertEqual(manifest_consistency_errors(manifest), list(expected))

    def completed_manifest(self):
        manifest = deepcopy(self.sample)
        manifest.update(
            status="succeeded",
            started_at="2026-12-11T02:00:00Z",
            finished_at="2026-12-11T02:00:01Z",
        )
        manifest["outputs"][0]["sha256"] = "a" * 64
        return manifest

    def test_missing_required_metadata_fails_at_its_parent(self):
        for path, field in (
            ([], "experiment_id"),
            ([], "code_commit"),
            (["datasets", 0], "provider"),
            (["datasets", 0], "retrieved_at"),
            (["datasets", 0, "observation_window"], "start"),
            (["strategy"], "parameters"),
            (["execution"], "settings"),
            (["execution", "cost_assumptions"], "commissions"),
        ):
            with self.subTest(path=path, field=field):
                manifest = deepcopy(self.sample)
                parent = manifest
                for part in path:
                    parent = parent[part]
                del parent[field]
                self.assert_schema_error(manifest, path, "required")

    def test_invalid_environment_metadata_is_rejected(self):
        for field, value, path, rule in (
            ("platform", " ", ["platform"], "pattern"),
            ("runtimes", {}, ["runtimes"], "minProperties"),
            ("dependencies", {"package": 1}, ["dependencies", "package"], "type"),
        ):
            with self.subTest(field=field):
                manifest = deepcopy(self.sample)
                manifest["environment"][field] = value
                self.assert_schema_error(manifest, ["environment", *path], rule)

    def test_missing_and_malformed_output_references_are_rejected(self):
        for value, path, rule in (
            ([], ["outputs"], "minItems"),
            ([{"sha256": "a" * 64}], ["outputs", 0], "required"),
            ([{"path": "output\n.json", "sha256": "a" * 64}], ["outputs", 0, "path"], "not"),
            ([{"path": "output.json", "sha256": "incorrect"}], ["outputs", 0, "sha256"], "pattern"),
        ):
            with self.subTest(value=value):
                manifest = self.completed_manifest()
                manifest["outputs"] = value
                self.assert_schema_error(manifest, path, rule)

    def test_planned_run_cannot_be_relabelled_as_succeeded_without_records(self):
        manifest = deepcopy(self.sample)
        manifest["status"] = "succeeded"
        self.assert_schema_error(manifest, [], "required")
        self.assert_schema_error(manifest, ["outputs", 0], "required")

    def test_review_evidence_must_be_nonblank(self):
        manifest = self.completed_manifest()
        manifest["validation"] = {"status": "passed", "reviewer": "reviewer", "evidence": [" "]}
        self.assert_schema_error(manifest, ["validation", "evidence", 0], "pattern")

    def test_bad_hash_syntax_and_well_formed_mismatched_bytes_are_distinct(self):
        manifest = deepcopy(self.sample)
        artifact = manifest["datasets"][0]["artifacts"][0]
        artifact["sha256"] = "not-a-digest"
        self.assert_schema_error(manifest, ["datasets", 0, "artifacts", 0, "sha256"], "pattern")
        content = b"abc"
        artifact["sha256"] = "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
        self.assert_consistency_errors(manifest)
        self.assertTrue(artifact_digest_matches(artifact, content))
        self.assertFalse(artifact_digest_matches(artifact, content + b"\n"))

    def test_conflicting_digests_for_one_reference_are_rejected(self):
        manifest = self.completed_manifest()
        inputs = manifest["datasets"][0]["artifacts"]
        inputs.append({**inputs[0], "sha256": "b" * 64})
        manifest["outputs"].append({**manifest["outputs"][0], "sha256": "b" * 64})
        self.assert_consistency_errors(
            manifest,
            "datasets[0].artifacts[2].sha256: conflicts with an earlier digest for this path",
            "outputs[1].sha256: conflicts with an earlier digest for this path",
        )

    def test_observation_window_and_execution_timestamps_cannot_be_reversed(self):
        manifest = self.completed_manifest()
        observation = manifest["datasets"][0]["observation_window"]
        observation["start"], observation["end"] = observation["end"], observation["start"]
        manifest["finished_at"] = "2026-12-11T03:59:59.999+02:00"
        self.assert_consistency_errors(
            manifest,
            "datasets[0].observation_window: start must not follow end",
            "finished_at: must not precede started_at",
        )

    def test_empty_and_overlapping_fold_windows_are_rejected(self):
        manifest = deepcopy(self.sample)
        manifest["splits"] = [{
            "train": window("2026-12-04T01:00:00Z", "2026-12-04T01:02:00Z"),
            "validation": window("2026-12-04T03:01:30+02:00", "2026-12-04T03:03:00+02:00"),
            "test": window("2026-12-04T01:02:30Z", "2026-12-04T01:02:30Z"),
        }]
        self.assert_consistency_errors(
            manifest,
            "splits[0].validation: overlaps or precedes the preceding phase",
            "splits[0].test: start must precede end",
            "splits[0].test: overlaps or precedes the preceding phase",
        )

    def test_reversed_test_start_order_between_folds_is_rejected(self):
        manifest = deepcopy(self.sample)
        manifest["splits"] = [
            {
                "train": window("2026-12-04T01:00:00Z", start),
                "validation": None,
                "test": window(start, "2026-12-04T01:04:00Z"),
            }
            for start in ("2026-12-04T01:03:00Z", "2026-12-04T01:02:00Z")
        ]
        self.assert_consistency_errors(
            manifest,
            "splits[1].test: folds must be listed in test-start order",
            "splits[1].test: overlaps or precedes the preceding test-window end",
        )

    def test_walk_forward_fixture_duplicate_and_extended_test_windows_are_rejected(self):
        fold_one = {
            "train": window("2025-01-02T00:00:00Z", "2025-01-03T00:00:00Z"),
            "validation": window("2025-01-03T00:00:00Z", "2025-01-04T00:00:00Z"),
            "test": window("2025-01-04T00:00:00Z", "2025-01-05T00:00:00Z"),
        }
        fold_two = {
            "train": window("2025-01-02T00:00:00Z", "2025-01-04T00:00:00Z"),
            "validation": window("2025-01-04T00:00:00Z", "2025-01-05T00:00:00Z"),
            "test": window("2025-01-05T00:00:00Z", "2025-01-06T00:00:00Z"),
        }

        manifest = deepcopy(self.sample)
        manifest["splits"] = [fold_one, deepcopy(fold_one)]
        self.assert_consistency_errors(
            manifest,
            "splits[1].test: overlaps or precedes the preceding test-window end",
        )

        manifest["splits"] = [fold_one, fold_two]
        manifest["splits"][0]["test"]["end"] = "2025-01-05T12:00:00Z"
        self.assert_consistency_errors(
            manifest,
            "splits[1].test: overlaps or precedes the preceding test-window end",
        )

    def test_adjacent_fold_windows_and_submicrosecond_precision_are_valid(self):
        manifest = deepcopy(self.sample)
        manifest["splits"] = [{
            "train": window("2026-12-04T01:02:00.0000001Z", "2026-12-04T01:02:00.0000002Z"),
            "validation": None,
            "test": window("2026-12-04T03:02:00.0000002+02:00", "2026-12-04T01:04:00Z"),
        }]
        self.assert_consistency_errors(manifest)

    def test_consistency_checks_accept_lowercase_rfc3339_separators(self):
        manifest = deepcopy(self.sample)
        manifest["datasets"][0]["observation_window"] = window(
            "2026-12-04t01:00:00z", "2026-12-04t01:04:00z"
        )
        manifest["splits"] = [{
            "train": window("2026-12-04t01:00:00z", "2026-12-04t01:02:00z"),
            "validation": None,
            "test": window("2026-12-04t01:02:00z", "2026-12-04t01:04:00z"),
        }]
        self.assert_consistency_errors(manifest)

    def test_dataset_cutoff_can_precede_evaluation_for_frozen_training_input(self):
        manifest = deepcopy(self.sample)
        dataset = manifest["datasets"][0]
        dataset["event_time_cutoff"] = "2026-12-04T01:02:00Z"
        dataset["availability_cutoff"] = "2026-12-04T01:02:00Z"
        manifest["splits"] = [{
            "train": window("2026-12-04T01:01:00Z", "2026-12-04T01:02:00Z"),
            "validation": None,
            "test": window("2026-12-04T01:02:00Z", "2026-12-04T01:04:00Z"),
        }]
        self.assert_consistency_errors(manifest)
        self.assert_consistency_errors(self.sample)
