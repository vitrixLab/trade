# QA v2 adoption audit | 25 December 2026

Target [qa/fe-localhost-eye-test-v2 at 7c5dd98](https://github.com/vitrixLab/trade/commit/7c5dd98a6c881bf60aa897ec0a9f9af661ab8fb0). [Full inventory of 86 PRs](qa-v2-adoption-2026-12-25.csv).

## Recommended sequence

1. Bring #47 and #66 into separate QA branches for review. Verify UTC offsets survive SQLite retries and reads, then check setup instructions on a clean checkout.
2. Start a separate port of draft #56 now. QA still tracks the backend ZIP and ZIP deployment instructions. Reconcile account tests, deployment tests and the deployment guide. Keep the second server protections from #115. Test Git preflight, rollback and Google outage handling before changing deployment.
3. Add #35 after draft review and #39 after testing every consumer of the common timestamp schema. Skip a separate #37 merge.
4. Compare #24 and #62 with current authorization and approval flows. Start with missing regression tests. For #62, the original 11 files expand to 101 paths against QA, with 28 conflicts.

## Evidence and limits

Of 35 open PRs, seven heads are in QA and #46 adds no changes. Ten have clean nonempty merges and 17 conflict. None directly targets QA v2. Keep promotion PRs open for their intended destinations.

Of 46 merged PRs, 41 heads and three additional merge commits are reachable. #26 and #27 merged elsewhere. Of five closed PRs, three heads are reachable, #78 is included in #85 and #16 is obsolete. Reachability establishes history only. Later changes may supersede features.

Compared GitHub metadata with Git ancestry and simulated each missing head against the pinned target using git merge-tree. Trial paths include inherited work and conflicted files. For integrated merge commits the trial describes replaying the original head. Head checks refer to original PRs. The CSV lists conflict paths and revisions.

A combined uncommitted trial of #35, #39, #47 and #66 merged cleanly and passed git diff --check. SQLite unittest runs reported 3 fixture, 26 manifest and 43 workspace tests passing. The PowerShell wrapper returned a nonzero status with unittest output on stderr. No full CI, fresh setup, deployment or browser test was performed.

## Open PR decisions

| PR | Original target | Trial paths | Conflicts | Action | Reason |
|---|---|---:|---:|---|---|
| [#39](https://github.com/vitrixLab/trade/pull/39) | `research/experiment-manifest` | 7 | 0 | Conditional | Take the manifest validator including #37. Run all schema consumers against the shared timestamp pattern. |
| [#35](https://github.com/vitrixLab/trade/pull/35) (draft) | `main` | 6 | 0 | Conditional | Repair sample fixtures and validate schemas after draft review. |
| [#37](https://github.com/vitrixLab/trade/pull/37) | `main` | 4 | 0 | Duplicate | Included in #39. |
| [#66](https://github.com/vitrixLab/trade/pull/66) | `main` | 2 | 0 | First | Correct setup instructions. Verify the commands from a fresh checkout. |
| [#47](https://github.com/vitrixLab/trade/pull/47) | `main` | 2 | 0 | First | Preserve UTC on workspace creation, submission, decisions, retries and reads. |
| [#65](https://github.com/vitrixLab/trade/pull/65) | `main` | 1 | 0 | Hold | Reconcile issue #25 documentation with #26 and #27. Investigate failed checks. |
| [#38](https://github.com/vitrixLab/trade/pull/38) | `fix/baseline-order-costs` | 3 | 2 | Hold | Proposed minimum differs from current zero default. Test configured minimum separately. |
| [#30](https://github.com/vitrixLab/trade/pull/30) | `main` | 5 | 0 | Hold | Callback lacks state validation, code exchange and session creation. Keep current sign-in flow. |
| [#118](https://github.com/vitrixLab/trade/pull/118) (draft) | `qa/fe-localhost-eye-test` | 0 | 0 | Integrated | Head reachable from QA. |
| [#88](https://github.com/vitrixLab/trade/pull/88) | `dev` | 0 | 0 | Integrated | Head reachable from QA. |
| [#84](https://github.com/vitrixLab/trade/pull/84) | `dev` | 0 | 0 | Integrated | Head reachable from QA. |
| [#76](https://github.com/vitrixLab/trade/pull/76) | `main` | 0 | 0 | Integrated | Head reachable from QA. |
| [#75](https://github.com/vitrixLab/trade/pull/75) | `main` | 0 | 0 | Integrated | Head reachable from QA. |
| [#73](https://github.com/vitrixLab/trade/pull/73) | `main` | 0 | 0 | Integrated | Head reachable from QA. |
| [#72](https://github.com/vitrixLab/trade/pull/72) | `main` | 0 | 0 | Integrated | Head reachable from QA. |
| [#46](https://github.com/vitrixLab/trade/pull/46) | `main` | 0 | 0 | No change | Trial merge produces the same QA tree. |
| [#56](https://github.com/vitrixLab/trade/pull/56) (draft) | `feat/108-pythonanywhere-console-git-sync` | 13 | 3 | Priority port | Bring Git sync, preflight, inventory and Google outage tests forward. Preserve #115 and verify both server configurations separately. |
| [#85](https://github.com/vitrixLab/trade/pull/85) | `dev` | 7 | 1 | Research | Evaluate multi-regime simulation offline. Includes #78. |
| [#50](https://github.com/vitrixLab/trade/pull/50) | `main` | 11 | 1 | Research | Keep worker preview and replay in an isolated demo. |
| [#49](https://github.com/vitrixLab/trade/pull/49) | `main` | 12 | 0 | Research | Extract BSM boundary tests after #47. Its head includes #47. |
| [#40](https://github.com/vitrixLab/trade/pull/40) | `main` | 6 | 1 | Research | Evaluate offline walk-forward validation separately. |
| [#87](https://github.com/vitrixLab/trade/pull/87) | `dev` | 15 | 2 | Selective | Compare corrections with AAP 1.2.2 from #96. Skip archived binaries. |
| [#70](https://github.com/vitrixLab/trade/pull/70) | `feat/google-callback-login` | 89 | 25 | Selective | Compare tenancy documentation with #32 before taking any remaining guidance. |
| [#67](https://github.com/vitrixLab/trade/pull/67) | `feat/week2-worker-runs` | 14 | 5 | Selective | Recheck guest restrictions in current API tester. Keep OpenRouter controls. |
| [#62](https://github.com/vitrixLab/trade/pull/62) | `agent1/51-p0-workflow` | 101 | 28 | Selective | Compare dated submissions, invitations and shared history with current approvals. Extract missing cases. |
| [#59](https://github.com/vitrixLab/trade/pull/59) (draft) | `feat/week2-worker-runs` | 102 | 28 | Selective | Extract review workflow regressions. Preserve the current desk UI. |
| [#52](https://github.com/vitrixLab/trade/pull/52) | `feat/week2-worker-runs` | 89 | 25 | Selective | Extract independent regression cases after checking #59 overlap. |
| [#48](https://github.com/vitrixLab/trade/pull/48) | `main` | 9 | 5 | Selective | Compare specialist pilot cases with current pilot documentation. |
| [#45](https://github.com/vitrixLab/trade/pull/45) | `main` | 3 | 3 | Selective | QA already uses half-up rounding and provenance. Compare edge cases only. |
| [#41](https://github.com/vitrixLab/trade/pull/41) | `main` | 3 | 3 | Selective | Check cutoff boundary tests against current history_as_of behavior. |
| [#31](https://github.com/vitrixLab/trade/pull/31) | `fix/research-contracts-and-auth-matrix` | 41 | 8 | Selective | Take onboarding test cases only. Original three files would bring 41 paths. |
| [#24](https://github.com/vitrixLab/trade/pull/24) | `qa/fe-localhost-eye-test` | 38 | 6 | Selective | Port contract and authorization matrix tests against current roles. Skip legacy UI artifacts. |
| [#109](https://github.com/vitrixLab/trade/pull/109) | `dev` | 33 | 0 | Skip | Includes #28 and audit material. Failed checks. |
| [#36](https://github.com/vitrixLab/trade/pull/36) | `main` | 4 | 2 | Skip | QA already calculates costs using full order notional. |
| [#28](https://github.com/vitrixLab/trade/pull/28) | `main` | 33 | 0 | Skip | Token-savings experiment and generated review material are outside product QA. |

## AAP annotation

Prepared by OpenAI Codex, GPT-6, Codex CLI 0.172.0. Recommendations await maintainer review.

```json
{
  "schema_version": "1.2.2",
  "namespace": "vitrixLab/trade",
  "id": "QA-V2-PR-INVENTORY-20261225",
  "title": "QA v2 adoption audit",
  "description": "Recommendations inferred from PR history, trial merges and targeted tests.",
  "type": "audit",
  "lifecycle_status": "DRAFT",
  "claim_status": "INFERRED",
  "revision": "7c5dd98a6c881bf60aa897ec0a9f9af661ab8fb0",
  "source": {
    "reference": "https://github.com/vitrixLab/trade/commit/7c5dd98a6c881bf60aa897ec0a9f9af661ab8fb0",
    "authority": "ORIGINATING",
    "persistence_class": "P2",
    "revision": "7c5dd98a6c881bf60aa897ec0a9f9af661ab8fb0"
  },
  "relationships": [
    {
      "type": "references",
      "target_id": "https://github.com/vitrixLab/trade/pull/131"
    }
  ],
  "conformance_level": "L1",
  "updated_at": "2026-12-25T05:39:44Z"
}
```
