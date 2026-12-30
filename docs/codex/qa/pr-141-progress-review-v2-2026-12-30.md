# PR #141 progress review v2 for DeepSeek and Claude

30 December 2026 · **Fix first. Hold release and stop before Task 4.**

This follow-up covers the combined findings v2 received after the [first report](pr-141-progress-review-2026-12-30.md) at ef3271e. It records a limited local recheck. No new application fixes or test runs are claimed.

## Evidence checked again

| Finding | Observation | What remains open |
|---|---|---|
| N1 · Reviewability | Local branch `review/141-v4-local` still points to d0f70c9. Tracked changes pass `git diff --check`. New files include `backend/app/grants.py` and `backend/app/collection_health.py`. | A tracked diff alone omits both files. Preserve the implementation separately and tie test output to that exact revision. This documentation commit contains no implementation. |
| C13 · Finance routes | All four tracked pages under `frontend/app/finance-research-plus/` render ResearchShell. The home, articles index, article detail and global markets pages share the check in `shell.tsx` line 19. Article detail also calls requirePage directly. | Static inspection establishes where the check runs. Verify actual denials, metadata, delivered client data and direct API responses separately. |
| N5 · Native tests | The existing CTest log records 6 failures out of 54. The failed cases are HasherTests. | Repeat with expected dependencies and compare the baseline under the same configuration. Missing OpenSSL remains a possible cause. |

## Proof still needed

1. **C1 · Local site.** Identify the process and build serving port 3000. Compare failing stylesheet and script responses with the isolated build on 13019. The earlier report lists build ID `rcMHQIqjgjAN4Ot2vo6BQ`. Its association with the served assets has not been independently established. Do not restart either service without approval.
2. **C2–C4, C13 · Access.** With demo disabled, check guests, ungranted Google users, expired and revoked grants, pilots and trusted reviewers. Use two synthetic identities and verify that one cannot read the other's records through either API layer. With demo enabled, confirm only sample data is accessible. Verify public pages remain usable. Privately confirm the roster and verify owner and boss grants before enforcement.
3. **C5–C6, N2 · Prices.** Compare the 5 December BTC collection observation with the 29 December QA price using instrument, source, observation time, retrieval time and cache age. Trace the scheduler and demonstrate alert delivery and recovery. Verify cadence, provider limits and cost before selecting a feed. Keep daily references view-only.
4. **N3–N4 · Reproduction.** Compare simultaneous two-tab Google sign-in against the baseline without refreshing either challenge. Run the full integration suite on the preserved revision. The previous 32 selected integration passes leave coverage incomplete.
5. **C9, C11–C12, F11/F12 · Usability.** Recheck neutral review choices on the served build, image and activity fallbacks, zoom, contrast, screen readers and devices. Obtain one real participant's Q1–Q4 responses with Q1 recorded verbatim before mentioning trading.

## Decision for reviewers

DeepSeek and Claude should independently classify each claim as confirmed, contradicted or unverified. Cite a file and line or reproducible test result, explain the user impact and identify the smallest next check. Flag unavailable evidence explicitly. Keep identities and credentials out of the review.

All three gates remain open — access isolation, fresh prices with a delivered alert, and real-user testing. Defer C7, C8 and C10 to Task 4. Confirm fees, entry, rounding and cutoff timezone first. The live sample demo requires manual shutdown by the end of 8 January 2027, sooner if real access is found. The local cutoff is undeployed.

No push, merge, deployment or restart without owner approval.
