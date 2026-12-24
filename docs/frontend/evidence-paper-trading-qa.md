# Evidence paper pilot verification

[Plan](./evidence-paper-trading.md) · [Issue #129](https://github.com/vitrixLab/trade/issues/129) · [Draft PR #130](https://github.com/vitrixLab/trade/pull/130) · [Tested revision](https://github.com/vitrixLab/trade/commit/47566652f682948f065b2b8cfb5c6023475e587e)

## Local checks

| Scope | Observation | Evidence |
| --- | --- | --- |
| EP-01 | At 320px the signed-out ticket was locked on both evidence routes. The rules and credits anchors resolved. Keyboard bypass reached the frame credit. | Browser checks |
| EP-02 | Pending, rejected, expired, wrong-author, changed input, superseded and wrong-pair confirmations were refused. | Workspace tests |
| EP-03 | An ETHUSD bid for 2 units at an illustrative $100 with a $101 limit produced a $200.20 total including $0.20 fees. Duplicate confirmation was rejected in the API tests. | Browser and workspace tests |
| EP-04 | A bot confirmation produced an inactive draft audit event with zero cost. | Workspace tests |
| EP-05–06 | Next.js production build passed. 42 workspace tests and nine selected browser checks passed. A subsequent JSX apostrophe escape in Terms passed targeted ESLint. Local merge-tree check against #128 at a4e3b24 was clean. | Local test run, OpenAI Codex GPT-6, CLI 0.172.0 |

## Reproduction and limits

From backend, run `python -m unittest discover -s tests -p test_workspace_plans.py` with a disposable file-backed SQLite DATABASE_URL. The tests override get_db. From frontend, use `npm run build -- --webpack` with the BFF backend origin configured. Run Playwright with Chrome against loopback. The selected specs cover evidence-paper, accessibility-followup, charts, evidence and pair-hub.

For the two-account test, use an isolated FastAPI development instance on 18529 and Next on 3129. Use the workspace test fixture ws-alpha with separate, temporary owner and reviewer sessions. Set AUTH_FRONTEND_ORIGIN to http://127.0.0.1:3129. Pass the short-lived session values through PAPER_TEST_AUTHOR and PAPER_TEST_REVIEWER locally. Do not store values in the repository. The reviewer decision uses the API. Market responses are fixtures. No live funds, scheduler, production credentials or external account were used.

The new ticket uses the existing workspace tables. The POST under /api/v1/workspaces/{workspace_id}/paper/{symbol} creates an edition and review plan. GET reads the latest exercise for its author. POST to the same path plus /confirm accepts only plan_id, checks the current decision and records one event. Apply the existing workspace schema before testing in a new environment.

Human review, concurrent load testing, real provider verification and closed beta sign-off remain open. No live execution, account ledger, persistent resting orders or active bot engine is included.

## AAP 1.2.2 annotation

```json
{
  "schema_version": "1.2.2",
  "namespace": "vitrixLab/trade",
  "id": "EP-QA-129",
  "title": "Local paper exercise checks",
  "description": "Observed local test results for EP-01 through EP-06 only.",
  "type": "verification_result",
  "lifecycle_status": "DRAFT",
  "claim_status": "VERIFIED",
  "revision": "47566652f682948f065b2b8cfb5c6023475e587e",
  "source": {
    "reference": "https://github.com/vitrixLab/trade/issues/129",
    "authority": "ORIGINATING",
    "persistence_class": "P3"
  },
  "relationships": [
    {
      "type": "references",
      "target_id": "EP-PLAN-129"
    }
  ],
  "evidence": [
    {
      "evidence_id": "EP-TEST-129-1",
      "reference": "https://github.com/vitrixLab/trade/blob/47566652f682948f065b2b8cfb5c6023475e587e/backend/tests/test_workspace_plans.py",
      "persistence_class": "P2",
      "artifact_ref": "EP-QA-129",
      "applicable_revision": "47566652f682948f065b2b8cfb5c6023475e587e",
      "verification_status": "VERIFIED",
      "method": "unittest with SQLite"
    },
    {
      "evidence_id": "EP-TEST-129-2",
      "reference": "https://github.com/vitrixLab/trade/blob/47566652f682948f065b2b8cfb5c6023475e587e/frontend/e2e/evidence-paper.spec.ts",
      "persistence_class": "P2",
      "artifact_ref": "EP-QA-129",
      "applicable_revision": "47566652f682948f065b2b8cfb5c6023475e587e",
      "verification_status": "VERIFIED",
      "method": "Local Chrome with isolated FastAPI fixture"
    }
  ],
  "conformance_level": "L1",
  "updated_at": "2026-12-24T16:30:00Z"
}
```
