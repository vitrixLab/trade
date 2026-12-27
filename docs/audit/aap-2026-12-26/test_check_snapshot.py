"""Test the dated branch mappings using disposable copies, including rehashed inputs."""

import csv
import hashlib
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path


SOURCE = Path(__file__).resolve().parent


class BranchChecks(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        for name in ("SHA256SUMS", "plan.json", "check_snapshot.py"):
            shutil.copyfile(SOURCE / name, self.root / name)
        for path in SOURCE.glob("*.csv"):
            shutil.copyfile(path, self.root / path.name)

    def edit(self, field, value, branch="77-portfolio-monte-carlo-simulation", rehash=True):
        self.edit_row("branches.csv", "branch", branch, field, value, rehash)

    def edit_row(self, name, key, identifier, field, value, rehash=True):
        with (SOURCE / name).open(encoding="utf-8-sig", newline="") as stream:
            rows = list(csv.DictReader(stream))
        target = next(row for row in rows if row[key] == identifier)
        self.assertNotEqual(target[field], value)
        target[field] = value
        path = self.root / name
        with path.open("w", encoding="utf-8-sig", newline="") as stream:
            writer = csv.DictWriter(stream, fieldnames=rows[0].keys(), lineterminator="\n")
            writer.writeheader()
            writer.writerows(rows)
        if rehash:
            manifest = (SOURCE / "SHA256SUMS").read_text(encoding="ascii")
            old = hashlib.sha256((SOURCE / name).read_bytes()).hexdigest()
            new = hashlib.sha256(path.read_bytes()).hexdigest()
            (self.root / "SHA256SUMS").write_bytes(manifest.replace(old, new).encode("ascii"))

    def check(self, error=None):
        result = subprocess.run(
            [sys.executable, "-I", "-B", str(self.root / "check_snapshot.py")],
            capture_output=True, text=True, check=False,
        )
        if error is None:
            self.assertEqual(result.returncode, 0, result.stderr)
            self.assertIn("TR-01 verified locally", result.stdout)
        else:
            self.assertNotEqual(result.returncode, 0)
            self.assertIn(error, result.stderr)

    def test_unchanged_capture_including_empty_links_and_historical_tips(self):
        self.check()

    def test_digest_checked_first(self):
        self.edit("linked_issues", "#999999", rehash=False)
        self.check("Snapshot integrity check failed")

    def test_rehashed_branch_references(self):
        for field, valid, other_kind, other_branch in (
            ("linked_issues", "#77", "#85", "#51"),
            ("pr_heads", "#85", "#77", "#47"),
        ):
            for value, reason in (
                ("#999999", "unknown record"),
                (other_kind, "wrong kind"),
                (other_branch, "wrong branch"),
                (valid + " " + valid, "duplicate"),
                (valid[1:], "malformed"),
                ("", "missing reference"),
            ):
                with self.subTest(field=field, value=value):
                    self.edit(field, value)
                    self.check(f"77-portfolio-monte-carlo-simulation {field}: {reason}")

    def test_fork_named_main_is_not_a_local_pr_head(self):
        self.edit("pr_heads", "#65", branch="main")
        self.check("main pr_heads: fork")

    def test_record_side_branch_cardinality(self):
        branch = "77-portfolio-monte-carlo-simulation"
        for number, field in (("77", "development_branches"), ("85", "head")):
            with self.subTest(number=number):
                self.edit_row("records.csv", "number", number, field, f"{branch} {branch}")
                self.check(f"#{number} {field}: duplicate branch")
        for head in ("", f"{branch} main"):
            with self.subTest(head=head):
                self.edit_row("records.csv", "number", "85", "head", head)
                self.check("#85 head: expected one branch")


if __name__ == "__main__":
    unittest.main()
