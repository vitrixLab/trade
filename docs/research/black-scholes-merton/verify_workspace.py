"""Replay VOL01 and VOL02 with the existing FastAPI test harness and a disposable DB."""

import io
import json
import sys
import unittest
from contextlib import redirect_stdout
from hashlib import sha256
from pathlib import Path

import verify_reference

HERE = Path(__file__).resolve().parent
BACKEND = HERE.parents[2] / "backend"
sys.path[:0] = [str(BACKEND), str(BACKEND / "tests")]

import test_workspace_plans as workspace
from sqlalchemy import select, update

from app.db.accounts import members
from app.db.plans import audit_events, idempotency_keys, plan_decisions


REFERENCE = "4dc07999f10f0deef6ee17c2ca696f70548f1b6c"
INPUTS = {
    "european-reference.csv": "3418858630f3d479f2e9893fe31c8ca4de28f2ce0403042a551ebec4ff1d8732",
    "hedge-ledger.csv": "64265ef47d02bb33640b194879198bfb14b2169ebe384290c43a0ecc69fc77aa",
}


class VolatilityTrace(workspace.WorkspacePlansTests):
    def test_pinned_review(self):
        for filename, digest in INPUTS.items():
            raw = (HERE / filename).read_bytes().replace(b"\r\n", b"\n")
            self.assertEqual(sha256(raw).hexdigest(), digest, filename)
        checks = io.StringIO()
        with redirect_stdout(checks):
            verify_reference.main()
        close = verify_reference.rows("hedge-ledger.csv")[-1]
        self.assertEqual(close["cash_after"], "-2.6648010946")
        self.assertEqual(float(close["shares_after"]), 0)
        opening = next(row for row in verify_reference.rows("european-reference.csv")
                       if row["case_id"] == "OPEN")
        measures = {
            "reference": REFERENCE,
            **INPUTS,
            "calculator": "European BSM / discrete hedge v1",
            "model_and_prompt": "No generative model or prompt",
            "scope": "Synthetic path, USD per option, no historical admission",
            "policy": "research-only-v1",
            "fees_usd": "0.01 option entry plus 0.01 per absolute share traded",
            "cash_after": close["cash_after"],
            "shares_after": close["shares_after"],
            **{f"open_{key}": value for key, value in opening.items()},
        }
        root = "/api/v1/workspaces/ws-alpha"
        analyst = self._as("user-analyst")
        reviewer = self._as("user-reviewer")
        self.addCleanup(analyst.close)
        self.addCleanup(reviewer.close)
        evidence = {
            "source": "VOL02 synthetic hedge ledger v1",
            "observed_at": "2026-12-11T00:00:00Z",
            "measures": [[key, value] for key, value in measures.items()],
        }
        statuses = {}

        def post(name, client, url, payload, expected, key=None):
            headers = {"Idempotency-Key": key} if key else {}
            response = self._post(client, url, json=payload, headers=headers)
            self.assertEqual(response.status_code, expected, (name, response.text))
            statuses[name] = response.status_code
            return response.json()

        edition = post("evidence", analyst, root + "/evidence", evidence, 201)["edition_id"]
        plan = {
            "summary": "VOL01 review of a synthetic hedge. Assess evidence sufficiency only.",
            "evidence_edition_ids": [edition],
        }
        submit_key, decide_key = "vol01-submit-v1", "vol01-decide-v1"
        plans = root + "/plans"
        submitted = post("submit", analyst, plans, plan, 201, submit_key)
        plan_id = submitted["plan_id"]
        retry = post("retry_submit", analyst, plans, plan, 200, submit_key)
        self.assertEqual(retry["plan_id"], plan_id)
        self.assertEqual(retry["submitted_at"], submitted["submitted_at"])
        post("changed_submit", analyst, plans, dict(plan, summary="Changed"), 409, submit_key)

        # A newer edition must not replace the edition the analyst cited.
        later = post("successor", analyst, root + "/evidence",
                     dict(evidence, source="Later uncited exercise"), 201)
        self.assertNotEqual(later["edition_id"], edition)
        url = f"{plans}/{plan_id}"
        decision = {
            "outcome": "rejected",
            "reason": "Reconciled synthetic cash flows cannot support a historical performance claim.",
        }
        decisions = url + "/decisions"
        with self.Session.begin() as db:
            db.execute(update(members).where(
                members.c.workspace_id == "ws-alpha", members.c.user_id == "user-analyst",
            ).values(role="reviewer"))
        post("self_review", analyst, decisions, decision, 403, decide_key)
        first = post("review", reviewer, decisions, decision, 200, decide_key)
        second = post("retry_review", reviewer, decisions, decision, 200, decide_key)
        self.assertEqual(first, second)
        self.assertTrue(first["decided_at"].endswith(("Z", "+00:00")))
        post("changed_review", reviewer, decisions, dict(decision, outcome="approved"), 409, decide_key)
        post("second_decision", reviewer, decisions, decision, 409, "vol01-decide-another")
        response = reviewer.get(url)
        self.assertEqual(response.status_code, 200)
        detail = response.json()
        self.assertEqual(detail["status"], "decided")
        self.assertEqual(detail["submitted_by"], "user-analyst")
        self.assertEqual(detail["decision"]["reviewer_id"], "user-reviewer")
        self.assertEqual(detail["decision"]["outcome"], "rejected")
        self.assertEqual(detail["evidence_edition_ids"], [edition])
        self.assertEqual(len(detail["evidence_editions"]), 1)
        cited = detail["evidence_editions"][0]
        self.assertEqual(cited["edition_id"], edition)
        self.assertEqual(cited["measures"], evidence["measures"])
        with self.Session() as db:
            decisions_saved = db.execute(select(plan_decisions)).all()
            self.assertEqual(len(decisions_saved), 1)
            self.assertEqual(decisions_saved[0].plan_id, plan_id)
            events = db.execute(select(audit_events).where(audit_events.c.target == plan_id)).all()
            self.assertCountEqual([(event.actor_id, event.action) for event in events], [
                ("user-analyst", "plan.submitted"), ("user-reviewer", "plan.rejected"),
            ])
            keys = db.execute(select(idempotency_keys).where(
                idempotency_keys.c.result_ref == plan_id,
            )).all()
            self.assertCountEqual([row.client_key for row in keys], [submit_key, decide_key])
        with self.Session.begin() as db:
            db.execute(update(members).where(
                members.c.workspace_id == "ws-alpha", members.c.user_id == "user-reviewer",
            ).values(status="revoked"))
        statuses["revoked_read"] = reviewer.get(url).status_code
        self.assertEqual(statuses["revoked_read"], 404)
        post("revoked_retry", reviewer, decisions, decision, 404, decide_key)
        print(json.dumps({
            "scope": "VOL01 and VOL02. Simulated users in a disposable FastAPI test database.",
            "http": statuses,
            "plan": detail,
            "uncited_edition": later["edition_id"],
            "retry_keys": {row.operation: row.client_key for row in keys},
            "retry_timestamps": {"submitted_at": retry["submitted_at"], "decided_at": second["decided_at"]},
            "audit": sorted(event.action for event in events),
            "decision_count": len(decisions_saved),
            "numerical_checks": checks.getvalue().splitlines(),
        }, indent=2, sort_keys=True))


if __name__ == "__main__":
    suite = unittest.TestSuite([VolatilityTrace("test_pinned_review")])
    sys.exit(0 if unittest.TextTestRunner().run(suite).wasSuccessful() else 1)
