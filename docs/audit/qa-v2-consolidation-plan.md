# Consolidated resolution PR for QA v2

**Draft plan · 25 December 2026**
PR title — Recover workspace, research and deployment fixes from earlier PRs
Development branch — `fix/qa-v2-legacy-pr-resolution` into `qa/fe-localhost-eye-test-v2`

Use one draft PR with independently reviewable commits. This replaces the separate-branch recommendation in the [audit](qa-v2-adoption-2026-12-25.md). The [86-PR inventory](qa-v2-adoption-2026-12-25.csv) records source revisions, targets, conflicts and the rationale for each decision.

Tracking issue [#132](https://github.com/vitrixLab/trade/issues/132)

## Issue context

Read the [issue index and parent links](qa-v2-issue-index.md#issues) or [look up a PR](qa-v2-issue-index.md#pr-lookup). The [reading guide](qa-v2-issue-index.md#reading-guide) groups related discussions. Include the relevant issue, its parent where present, and the specific acceptance criterion in each tracking row. Flag uncertain links for review before proposing closure.

The seven batches cover 21 distinct open PRs. Eight more are covered, three are deferred and three are excluded. These groups account for all 35 open PRs once.

## Starting point

Remote QA v2 matched [7c5dd98](https://github.com/vitrixLab/trade/commit/7c5dd98a6c881bf60aa897ec0a9f9af661ab8fb0). All 35 open heads and targets matched the inventory. None targets QA v2 directly. A previous combined trial of #47, #66, #35 and #39 reported 72 passing tests, with a nonzero shell result. Reproduce it with explicit process exit codes before relying on it.

1. Fetch QA v2 into a clean worktree. Recheck every selected head and target against the CSV. Recompute affected comparisons if either side moved. Run the baseline CI suites and save failures before changing code.
2. Open the draft with the audit, inventory and plan. Include one tracking row per open PR with source SHA, intended behavior, decision, destination commit or existing file and test, check result and outstanding risk.
3. Compare each source against its original merge base and then current QA. Use a traced cherry-pick for isolated commits. For mixed changes, port only the relevant hunks and record the source PR and SHA in the commit message. Preserve author credit. Review the cumulative diff after each batch.

## Commit sequence and acceptance criteria

| Batch | Source PRs | Work and completion evidence |
|---|---|---|
| 1. Workspace | #47 | Reproduce timestamp loss on SQLite. Verify UTC offsets and identical timestamps on create, submit, decide, retry, get and list. |
| 2. Research inputs | #35, #39, #37 | Review draft fixture changes first. Bring the manifest from #37 through #39 once. Validate good and malformed examples and all consumers of the shared timestamp schema. Ensure clean CI installs the validator dependencies. |
| 3. Setup | #66 | Run the documented commands in a clean checkout against the final dependency set. Record versions and exit codes. |
| 4. PythonAnywhere | #56 | Port Git sync and outage regression coverage in a standalone commit. Follow the rehearsal below. |
| 5. Access and approvals | #24, #31, #67, #62, #59, #52 | Build a matrix for guests, members, invitees, unrelated users and reviewers. Exercise onboarding, guest API restrictions, private invites, dated submissions, decisions and shared history. Keep unique regression tests and fix demonstrated gaps. Preserve current layouts, CBT login and BFF boundaries. |
| 6. Research correctness | #36, #38, #45, #41, #49 | Test full notional, zero default versus configured minimum, half-up rounding, cost provenance and observations before, at and after cutoff. Extract standalone Black-Scholes-Merton boundary tests where compatible. Avoid replaying #47 through #49. |
| 7. Documentation | #65, #70, #87, #48 | Compare issue #25 material with #26 and #27, tenancy guidance with #32, AAP with #96 and pilot cases with current docs. Investigate #65 check failure before adopting affected content. Keep only verified corrections. |

Draft sources #35, #56 and #59 need direct review of selected changes. For #62 alone a full merge would touch 101 paths and conflict on 28. Preserve the current QA implementation wherever a test demonstrates equivalent behavior. Record the evidence even when no code changes.

### PythonAnywhere rehearsal

Resolve the three #56 conflicts individually in `backend/tests/test_account.py`, `backend/tests/test_deployment.py` and `docs/pythonanywhere/deployment.md`. Retain Google outage handling and #115 protections for the second server. Inventory ZIP references and replace the deployment instructions with Git procedures. Verify remaining consumers before retiring any tracked package or script.

In disposable clones for each server configuration, verify repository, expected branch, clean checkout, saved previous SHA, fast-forward-only update, environment preservation, reload instructions and rollback to the recorded revision. Exercise dirty-tree, wrong-branch and diverged-history failures. Mock external services. Verify authenticated paper sample history and cache reuse across restart on the AI configuration. Keep secrets, live reloads and billable generation out of PR checks.

## Remaining open PRs

- **Already covered** — #72, #73, #75, #76, #84, #88 and #118 are reachable. #46 produced an identical tree. Record ancestry or tree evidence. Check relevant behavior for later regressions.
- **Defer** — #40, #50 and #85 belong in separate offline research or demo work. #85 includes closed #78. Record the missing prerequisites for each.
- **Exclude** — #30 lacks a complete callback flow. Preserve current sign-in. #28 and #109 contain unrelated experiment and audit outputs. Keep them out of the application diff.

For the 51 historical PRs, retain the CSV as the disposition record. #26 and #27 feed batch 7. Closed #16 stays retired. Do not infer that adoption into QA resolves an original PR against another branch.

## Ready for review

- Reconcile all 35 open rows. Each adopted change needs a commit and test result. Each omitted change needs an existing equivalent, a reason for exclusion or a specific follow-up. Link original PRs with references and avoid automatic closure.
- Run `git diff --check` against the latest target and the full `.github/workflows/integration.yml` suite, including CMake/CTest, Python suites, backend-origin tests, lint, Next.js build and Playwright. Report skips, pre-existing failures and actual exit codes. Resolve new failures before marking ready.
- Check desktop and mobile keyboard flows on login, workspace, approvals, API tester and research. Verify focus, denied access, retry behavior, UTC display and cached paper history. Use synthetic accounts and redacted evidence.
- Refresh the target before merge. Repeat affected comparisons and run CI on the final candidate. Attach the decision table, test summary, residual risks and rollback instructions. Request review of deployment and authorization changes explicitly.
- Prefer a merge commit to retain individual changes. Revert a defective commit with its dependent changes or revert the consolidation merge against its QA parent. Re-run affected checks. Server rollback is separate and only applies after an actual deployment.

## AAP annotation

Prepared by OpenAI Codex, GPT-6. This record describes proposed work. The linked inventory contains the prior audit observations.

```json
{
  "schema_version": "1.2.2",
  "namespace": "vitrixLab/trade",
  "id": "QA-V2-CONSOLIDATION-20261225",
  "title": "Consolidated resolution PR for QA v2",
  "description": "Recover selected changes and record a disposition for every earlier PR.",
  "type": "plan",
  "lifecycle_status": "DRAFT",
  "claim_status": "PLANNED",
  "revision": "7c5dd98a6c881bf60aa897ec0a9f9af661ab8fb0",
  "source": {
    "reference": "https://github.com/vitrixLab/trade/issues/132",
    "authority": "ORIGINATING",
    "persistence_class": "P4",
    "retrieved_at": "2026-12-25T05:39:44Z",
    "revision": "7c5dd98a6c881bf60aa897ec0a9f9af661ab8fb0"
  },
  "relationships": [
    {
      "type": "references",
      "target_id": "QA-V2-PR-INVENTORY-20261225"
    }
  ],
  "conformance_level": "L1",
  "updated_at": "2026-12-25T05:39:44Z"
}
```
