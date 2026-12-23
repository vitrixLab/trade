# Phase 1 local evidence for [#57](https://github.com/vitrixLab/trade/issues/57)

14 December 2026, Taipei. This working note leaves matrix designation,
baseline selection and readiness with the decision owner.

## Reproducible Desk source

The following commits share frontend tree `406d4c56c575190844ccf4f02e5ccd5728d09cb9`.
Only the frontend comparison is equivalent. The local changes under test
are outside both snapshots.

```powershell
git rev-parse d3090db682156aa390e51cf6925a163ec7cdfdef:frontend d4f60d129ca3a48de92a0e6d234daf033763854f:frontend
git archive --format=zip --output=build/desk-57.zip d3090db682156aa390e51cf6925a163ec7cdfdef -- frontend
Get-FileHash build/desk-57.zip
```

Local archive SHA-256 `7e02d9ee4000fc57448ba2e84ea6d2a85befcce7601ec4af3a4358e4ff1ac46b`.
Hosted availability remains unverified.

## Local checks

- Chromium passed the Desk navigation test against the existing loopback
  preview. It checks the Workspace label at 1280px for at least 4.5:1
  contrast and both menu and page overflow at 320px. Local stylesheet
  Git blob `84c1e1a1236ef54057e9e415d261a48da5ce7476`. The preview's
  build revision was unverified. Repeat from a clean build before sign-off.
- Workspace plan suite result was 52 passed, 1 skipped and 7 subtests
  passed, including the UTC regression. Local endpoint Git blob
  `61d8a460d0fccaf68fff72e4d90646437bf0d59a`.

## UTC follow-up

The [updated assessment summary](https://github.com/vitrixLab/trade/issues/57#issuecomment-7686114928)
identifies four checks. The local comparison used the same four test methods
with each revision's fixture setup because the historical backend lacks
the later private worker module. This is a targeted reproduction of the
reported behavior. The original 64-check assessment was not rerun.

| Historical check | Regression test | dbadc24 | Current working tree |
|---|---|---|---|
| Submission retry preserves the timestamp and UTC offset | `test_idempotency_retry_returns_same_plan` | Fail | Pass |
| Decision retry preserves the timestamp and UTC offset | `test_decision_retry_preserves_utc_instant` | Fail | Pass |
| Detail and queue preserve the UTC offset for submission and evidence creation | `test_detail_and_queue_preserve_submission_and_creation_utc` | Fail | Pass |
| Dated evidence and decision instants retain UTC on reopen | `test_reopened_evidence_and_decision_retain_utc` | Pass | Pass |

After the [coverage review](https://github.com/vitrixLab/trade/issues/57#issuecomment-7686253873),
the third test checks both timestamps on detail and queue before and after
a decision. All four decided-state assertions failed on dbadc24 and passed
locally. The current focused run passed four methods and ten subtests.
Retry comparisons accept equivalent UTC spellings and reject missing offsets.
Local review archive `build/utc57-review.zip` contains the endpoint, tests
and historical comparison harness. Its SHA-256 is
`3ba68293f0b7d48ef8ec4682e2e75c78152f764781617dabb7d0121595b5e03d`.

Both detail and queue subtests failed on the historical revision. Count
them as one check. Count #47's inherited change in #49 once. The suite
total above predates the split into separate tests. To repeat the focused
run, append `-k "retry_returns_same_plan or utc"` to the pytest command below.

Run from the repository root with project dependencies installed and
the local preview ports free.

```powershell
$env:PYTHONPATH="$PWD\build\pr-review-deps;$PWD\backend"
python -m pytest backend/tests/test_workspace_plans.py -q
Set-Location frontend
npm run build
npx playwright test --config playwright.desk.config.ts --grep "Desk navigation"
```

## Outstanding decisions

| Record | Evidence or decision still needed |
|---|---|
| #51 | Owner to designate matrix and immutable baseline, map builders and independent verifiers including cost and replay responsibility, and designate private storage and access owner privately. Record starting revisions at assignment. |
| #53 | Confirm invite and decision counts, windows, scope, synthetic roles and actual distinct sessions. Record each of authoring, queue completeness, decision integrity, deep links, isolation and security separately with evidence. |
| #55 and #25 | Ops to confirm the identification method and capture the running worker revision or digest separately from synced source. Keep deployed sign-in and session verification separate. |
| #54 | Customer validation and onboarding remain separate from workflow readiness. |
| #57 | Owner to reconcile reporting permissions, proposed pairings, added security scope, dates and proposed second 22 December decision before adopting the handout. |

Local checks establish no independent verification, merge, deployment or risk acceptance.
