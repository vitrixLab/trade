# PR #141 progress review v4 for DeepSeek and Claude · 30 December 2026

**Hold before Task 4.** The test patch (`v4-tests.patch`) covers local commits c567087, 5ad3436 and 98a1f4f on top of 2ec100f. It changes nine test and fixture files. No production access rule changed. The application build was reused because its sources were unchanged. A temporary Playwright config directed the API fixture to 18012 to leave existing processes alone.

Patch SHA-256 is `DDC61874E10E155E955C38005A953F63535C458E7EF6C8F633AE1706832BE1E9`.

## Independent review request

Compare these results with [v3](pr-141-progress-review-v3-2026-12-30.md). This branch publishes the report only. The implementation commits, patch and logs named here remain local. Mark any claim you cannot verify independently as unverified.

Please assess whether the revised tests preserve refusal checks, which identity boundaries still need coverage and what evidence would justify starting Task 4. Return Ready, Fix first or Do not use, with severity, supporting evidence and the smallest next check for each finding. Keep the audit read-only and omit account details.

## Verification

- Chromium (`v4-final.log`) passed 157 checks at 5ad3436 with Finance enabled. The only skipped case passed separately (`v4-paper.log`) with disposable author and reviewer sessions at 98a1f4f. All 158 cases passed across these configurations. The frontend tree was identical between those revisions.

- Backend (`v4-final-backend.log`) passed 119 checks using file-backed disposable SQLite at 5ad3436. QA (`v4-qa.log`) passed 13, origin (`v4-origin.log`) passed five and pilot proxy (`v4-bff.log`) passed at c567087. The only later changes were in dashboard.spec.ts and test_market_data.py.
- Repository (`v4-confirm-repo.log`) passed 16 checks at 98a1f4f. The earlier run (`v4-final-repo.log`) exposed a timing assumption. Recovery could finish more than a second after test start. The test now measures each simulated age from the actual recorded retrieval. It asserts healthy at 600 seconds and overdue at 601. This is a simulated watchdog check. It does not demonstrate external delivery.

## What the access checks establish

| Case | Observed locally |
|---|---|
| QA demo disabled by default | A demo POST returned 404 without setting a cookie. |
| QA demo explicitly enabled on a simulated preview | Sample profile and workspace only. Member pages redirected to Account, including all four Finance routes. Market indexes returned 401. The preview proxy refused forwarding tested member requests. |
| Google onboarding without a personal grant | Dashboard, sample portfolio and source, Approvals and estimate, team reviews, Finance home, articles, article detail and global markets redirected to Account with Finance enabled. The workspace plans API returned 403. |
| Granted reviewer | Dashboard, Approvals, assigned review queue and plans API returned 200. The backend reviewer decision test passed. |
| Granted pilot fixture outside that workspace | Dashboard and Approvals returned 200. The other workspace's queue and plans API returned 404. The focused run configured the synthetic pilot email. The full suite exercised grant and workspace membership separately. |
| Pilot history | The proxy returned a synthetic record to the designated pilot and 403 to another granted identity with no extra upstream request. The backend owner-boundary test also returned empty history and a cache miss for a second subject. This does not prove multi-pilot support with a shared upstream identity. |
| Invite misuse | Similar address refused. Concurrent claims by the intended user produced one success and one 404. No second membership was created. |
| Direct backend | With debug off, GET mock-trades and POST mock-trades, research, signal, summarize and chat under /api/v1/ai returned 401 for anonymous, demo-cookie and synthetic session-cookie requests. A signed viewer token returned 403. No provider call or saved record. The lifecycle of real researcher credentials remains unverified. |

## Test changes

The three previous failures expected access without a grant. Successful journeys now use a granted Google fixture and retain guest and ungranted assertions. The first full run (`v4-full.log`) passed those cases but exposed a separate dashboard login failure. That case now uses the challenge already issued by the sign-in page. It verifies both redirect and return navigation. This leaves real simultaneous Google sign-in unverified.

## Limits

All identities were disposable. No owner, boss, pilot or reviewer account was provisioned. Verify the private roster and actual grants before enforcing access. Production demo isolation, collector recovery and delivered alerts, the human Q1–Q4 session and the earlier six native test failures remain open. The live sample demo requires manual shutdown by the end of 8 January 2027, earlier if real data becomes accessible. Confirm timezone before relying on any cutoff.
