import json
import re
import unittest
from pathlib import Path

from jsonschema import Draft202012Validator, FormatChecker
from jsonschema.validators import validator_for
from referencing import Registry, Resource


ROOT = Path(__file__).resolve().parents[2]
SCHEMA_DIR = ROOT / "schemas"
EXAMPLES_DIR = ROOT / "examples"

FIXTURES = {
    "events.sample.json": "event.schema.json",
    "market-bars.sample.json": "market-bar.schema.json",
    "portfolio-snapshot.sample.json": "portfolio-snapshot.schema.json",
    "research-finding.sample.json": "research-finding.schema.json",
}


def load_json(path: Path):
    with path.open(encoding="utf-8") as stream:
        return json.load(stream)


class SampleFixtureSchemaTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.schemas = {
            path.name: load_json(path)
            for path in SCHEMA_DIR.glob("*.schema.json")
        }
        registry = Registry()
        for schema in cls.schemas.values():
            validator_for(schema).check_schema(schema)
            schema_id = schema.get("$id")
            if schema_id is None:
                continue
            registry = registry.with_resource(
                schema_id, Resource.from_contents(schema)
            )
        cls.registry = registry

    def test_all_four_documented_samples_validate(self):
        self.assertEqual(len(FIXTURES), 4)
        for fixture_name, schema_name in FIXTURES.items():
            with self.subTest(fixture=fixture_name):
                fixture = load_json(EXAMPLES_DIR / fixture_name)
                schema = self.schemas[schema_name]
                validator = Draft202012Validator(
                    schema,
                    registry=self.registry,
                    format_checker=FormatChecker(),
                )
                errors = sorted(
                    validator.iter_errors(fixture),
                    key=lambda error: (list(error.absolute_path), error.message),
                )
                self.assertEqual(
                    [],
                    [
                        f"{list(error.absolute_path)}: {error.message}"
                        for error in errors
                    ],
                )

    def test_research_sample_matches_the_findings_log_entry(self):
        sample = load_json(EXAMPLES_DIR / "research-finding.sample.json")
        log = (ROOT / "docs" / "RESEARCH_FINDINGS_LOG.md").read_text(
            encoding="utf-8"
        )
        pattern = rf"(?ms)^### {re.escape(sample['finding_id'])}\n(.*?)(?=^### |\Z)"
        match = re.search(pattern, log)
        self.assertIsNotNone(match, "sample finding ID must exist in the findings log")
        entry = match.group(1)
        self.assertIn(f"**Title:** {sample['title']}", entry)
        self.assertIn(f"**Finding type:** {sample['finding_type']}", entry)
        self.assertIn(f"**Executive finding:** {sample['executive_finding']}", entry)
        self.assertIn(f"**Limitations / confounders:** {sample['limitations']}", entry)

    def test_portfolio_sample_keeps_user_reported_provenance(self):
        sample = load_json(EXAMPLES_DIR / "portfolio-snapshot.sample.json")
        self.assertEqual("user_reported", sample["data_status"])
        self.assertTrue(
            all(
                position.get("verification_status") == "user_reported"
                for position in sample["positions"]
            )
        )


if __name__ == "__main__":
    unittest.main()
