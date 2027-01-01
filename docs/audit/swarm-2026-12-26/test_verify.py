"""Mutation tests for the offline swarm register. All writes are to temporary copies."""

import csv
import importlib.util
from pathlib import Path
import shutil
import tempfile
import unittest

ROOT = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location("audit_register", ROOT / "verify.py")
audit = importlib.util.module_from_spec(spec)
spec.loader.exec_module(audit)


class RegisterChecks(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name) / "audit"
        shutil.copytree(ROOT, self.root)

    def change(self, name, mutate, error, *, rehash=True):
        path = self.root / name
        with path.open(encoding="utf-8-sig", newline="") as stream:
            rows = list(csv.DictReader(stream))
        mutate(rows)
        with path.open("w", encoding="utf-8-sig", newline="") as stream:
            writer = csv.DictWriter(stream, fieldnames=rows[0].keys(), lineterminator="\n")
            writer.writeheader()
            writer.writerows(rows)
        if rehash:
            entries = [audit.digest(f) + "  " + f.relative_to(self.root).as_posix()
                       for f in audit.contents(self.root)]
            (self.root / "SHA256SUMS").write_bytes(("\n".join(entries) + "\n").encode("ascii"))
        with self.assertRaisesRegex(ValueError, error):
            audit.verify(self.root)

    def test_unchanged(self):
        audit.verify(self.root)

    def test_changed_digest(self):
        self.change("coverage.csv", lambda data: data.pop(), "digest mismatch", rehash=False)

    def test_unsupported_acceptance(self):
        self.change("coverage.csv", lambda data: data[0].update(acceptance="approved"),
                    "Working route")

    def test_missing_checked_review(self):
        self.change("batch6/a17/checked.csv", lambda data: data.pop(), "Checked review coverage")

    def test_prose_only_recovery_route(self):
        def misroute(rows):
            next(r for r in rows if r["pr"] == "66")["proposed_review_issue"] = "135"
        self.change("pr-routes.csv", misroute, "Recovery route 66")

    def test_wrong_source_line(self):
        self.change("coverage.csv", lambda data: data[0].update(line="999999"), "Alias")

    def test_unsupported_timeline(self):
        def remove_basis(rows):
            next(r for r in rows if r["strongest_signal"] == "timeline")["cross_reference_count"] = "0"
        self.change("relations.csv", remove_basis, "Relationship strength")


if __name__ == "__main__":
    unittest.main()
