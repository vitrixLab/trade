"""Executable examples of proposed specialist access rules, isolated from production."""

import json
import unittest
from dataclasses import dataclass, replace
from pathlib import Path
from unittest.mock import Mock

from verify_pilot import present


@dataclass(frozen=True)
class Grant:
    workspace: str = "alpha"
    member: str = "analyst-a"
    tier: str = "Pro"
    role: str = "analyst"
    active: bool = True
    seat: bool = True
    data_rights: bool = True


class Comparison:
    """Single-member comparison. Every step receives the current grant."""

    def __init__(self, grant):
        self.owner = (grant.workspace, grant.member)
        self.check(grant, "submit")
        self.result = None

    def check(self, grant, operation):
        if (grant.workspace, grant.member) != self.owner or not all((
            grant.active, grant.seat, grant.data_rights, grant.role in ("analyst", "owner")
        )):
            raise LookupError("Run unavailable")
        if operation in {"submit", "claim", "complete"} and grant.tier not in ("Pro", "Ent"):
            raise PermissionError("Comparison unavailable")

    def run(self, current, read_inputs):
        self.check(current(), "claim")
        inputs = read_inputs()
        self.check(current(), "complete")
        self.result = {key: inputs[key] for key in ("edition", "veto")}

    def read(self, grant, operation):
        self.check(grant, operation)
        if operation not in {"status", "evidence", "export"} or self.result is None:
            raise LookupError("Run unavailable")
        return self.result.copy()


class AccessExamples(unittest.TestCase):
    def setUp(self):
        self.active = Grant()
        self.job = Comparison(self.active)
        self.inputs = Mock(return_value={"edition": "ed-1", "veto": "LIMIT"})
        self.data = json.loads(Path(__file__).with_name("pilot-cases.json").read_bytes())

    def test_auth01_revocation_before_claim_or_completion(self):
        for change in ({"active": False}, {"seat": False}, {"data_rights": False}, {"role": "viewer"}):
            revoked = replace(self.active, **change)
            with self.assertRaises(LookupError):
                Comparison(revoked)
            with self.assertRaises(LookupError):
                self.job.run(lambda: revoked, self.inputs)
            self.inputs.assert_not_called()
            with self.assertRaises(LookupError):
                self.job.run(Mock(side_effect=[self.active, revoked]), self.inputs)
            self.assertIsNone(self.job.result)
            self.inputs.reset_mock()

    def test_auth02_hide_foreign_and_revoked_results(self):
        self.job.run(lambda: self.active, self.inputs)
        for change in ({"workspace": "bravo"}, {"member": "analyst-b"}, {"seat": False}):
            for operation in ("status", "evidence", "export"):
                with self.assertRaisesRegex(LookupError, "^Run unavailable$"):
                    self.job.read(replace(self.active, **change), operation)

    def test_auth03_downgrade_stops_comparisons_and_preserves_evidence(self):
        go = replace(self.active, tier="Go")
        with self.assertRaises(PermissionError):
            Comparison(go)
        with self.assertRaises(PermissionError):
            self.job.run(lambda: go, self.inputs)
        self.inputs.assert_not_called()
        previous = Comparison(self.active)
        previous.run(lambda: self.active, self.inputs)
        self.assertEqual(previous.read(go, "evidence"), self.inputs.return_value)

    def test_pref01_declined_or_expired(self):
        for case in self.data["scenarios"]:
            if case["id"] in {"declined", "expired"}:
                view = present(self.data, case, "Go", "coach")
                self.assertEqual(view["guidance"], "neutral")
                self.assertEqual(view["control"]["result"], case["expected"])

    def test_pref02_conflict_keeps_tighter_cap(self):
        case = next(c for c in self.data["scenarios"] if c["id"] == "conflict")
        view = present(self.data, case, "Ent", "researcher")
        self.assertTrue(view["clarify"])
        self.assertEqual(view["guidance"], "neutral")
        self.assertEqual(view["control"]["result"], ["30.00", "25.00", "LIMIT"])

    def test_pref03_private_fields_excluded_even_after_restore(self):
        snapshot = dict(self.inputs.return_value, reflection="private text", progress="Scout")
        for record in (snapshot, json.loads(json.dumps(snapshot))):
            self.job.run(lambda: self.active, lambda: record)
            self.assertEqual(self.job.read(self.active, "export"), self.inputs.return_value)
        with self.assertRaises(LookupError):
            self.job.read(replace(self.active, active=False), "export")

    def test_risk04_no_candidate_or_hidden_reason(self):
        for change, reason in [({"cap": None}, "POLICY_MISSING"),
                               ({"reported": "LIMIT"}, "OUTPUT_CONFLICT"),
                               ({"verified": False}, "REPLAY_VERIFICATION_FAILED")]:
            view = present(self.data, change, "Pro", "risk")["control"]
            self.assertEqual(view["candidate_count"], 0)
            self.assertEqual(view["result"][2], reason)
            self.assertTrue(view["warning"])
