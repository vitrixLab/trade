# PR #141 progress review v3 for DeepSeek and Claude · 30 December 2026

**Fix first. Stop before Task 4.** Local branch review/141-v4-local at 2ec100f5ad5da92d0ce73b164df33cf308c644b9, parent d0f70c9. Patch (`2ec100f.patch`) covers 31 files, 602 insertions and 91 deletions including grants and the collection watchdog. Both whitespace and reverse applicability checks passed. No push or release.

## Independent audit request

DeepSeek and Claude, review independently and read-only. Compare the [previous report](pr-141-progress-review-v2-2026-12-30.md) with the [PR baseline](https://github.com/vitrixLab/trade/tree/d0f70c93df063f178646e6562fe14d222c78b84e). The implementation is now committed locally. This documentation branch contains neither that commit nor the raw evidence. Filenames below identify local artifacts under build/. Mark claims you cannot inspect as unverified.

Return **Ready**, **Fix first** or **Do not use** for starting Task 4. Give severity, evidence, impact and the smallest next check. Omit secrets and account data.

1. Do the three browser failures reflect stale test assumptions, navigation regressions or both? Specify expected behavior with and without a grant.
2. What direct API, workspace and Finance checks remain before enforcement? Include cross-user access and pilot history.
3. What would explain the stale collection and prove alert delivery? Keep daily references view-only.
4. Which conclusions require a native baseline comparison, simultaneous browser sign-in or a human usability session?

Patch SHA-256 for matching a separately supplied copy is `1FCE0929E4ECE2B1D9D0A7DFC918E56D08D0722C92B989998A344E122375E663`.

## Test output

| Run | Result |
|---|---|
| Backend (`2ec100f-db.log`) and repository (`2ec100f-repo.log`) | 118 and 16 passed. Used file-backed disposable SQLite after missing psycopg2 and incompatible in-memory pooling blocked initial runs. |
| Production build (`2ec100f-rebuild.log`) | lkYpxvglKdMrgk-u0r-Fm. Used existing dependencies from fe-dev-local after the main install lacked two packages. Test API moved from occupied 18000 to 18012 through a temporary harness. |
| Full Chromium run (`2ec100f-integration.log`) | 137 passed, 3 failed, 15 skipped. Finance enabled (`2ec100f-pilot.log`) passed the 14 Finance cases. Two synthetic accounts (`2ec100f-paper.log`) passed the remaining replay case on 3129. Across configurations 152 of 155 passed. |
| QA (`2ec100f-qa.log`), origin (`2ec100f-origin.log`), pilot proxy (`2ec100f-bff.log`) | 13 QA and 5 origin tests passed. Pilot proxy checks passed. |
| Native (`2ec100f-ctest.log`) | Existing Windows build, 48 of 54 passed. Six HasherTests failed. OpenSSL headers missing. CMakeLists.txt:55 and src/Hasher.cpp:131 select a no-hash branch. No dependency-complete rebuild or separate native baseline comparison. Native sources unchanged. |

## Findings

- C1. Asset check (`2ec100f-http.log`) found three HTTP 500s among 16 assets on port 3000, PID 28888, build Cl9UC-2QT5H-GguwG-7z3. Main checkout on disk had lHH29ZlUm9Dm17KkI5lFs and lacked the requested stylesheet. Confirm process working directory before assigning cause. New test build on 13000 served all 16. Historical port 13019 was offline. No restart.
- C2–C4 and C13. The baseline shared check is in frontend/app/finance-research-plus/shell.tsx:19. Direct article metadata and page checks at articles/[id]/page.tsx:14,29 were added locally. Pilot disabled gave 404 on all four routes. With Finance enabled, guests went to login and demo users to account. The indexes API returned 401. Backend test_workspace_plans.py:778–803 exercised anonymous 401, nonmember 404, revoked or expired 403 and granted 200. Ungranted Google onboarding did not unlock plans. Production isolation and real grants remain unverified.
- Three failures. frontend/e2e/journeys.spec.ts:8 omits entitlement but expects workspace setup. At line 27 and in standalone-sources.spec.ts:16 the shared local user reaches account instead of dashboard or estimate. Preserve denial checks and use granted synthetic users for successful navigation. The remaining assertions after those failures are unverified.
- N3. Two outstanding challenges in one synthetic API client, no refresh, produced 401 then 200 in issuance order and 200 then 401 in reverse order on baseline (`proof-base-challenge.log`) and local (`qa141-v4-challenge.log`). Only the latest succeeded. This does not exercise concurrent real Google tabs.
- C5, C6 and N2. Public reads at 10:10 UTC showed Age 0 on both endpoints. Collection BTC observed 5 December 21:52:21.308 UTC and retrieved 376 ms later. Gold was dated 5 December and EUR 4 December. Pair analysis returned a Binance.US last trade observed 30 December 10:09:35.869 UTC. It reads trades separately from the collection snapshot. No historical replay of 29 December or proof of scheduler repair, notification delivery or recovery.
- C9, C11 and C12. 320px render (`2ec100f-render.log`) showed two unchecked radios, disabled submission after entering a reason, and three decoded related images. Public activity and news returned 200 via PowerShell. Python requests received 403. The previous news photo error remains unverified. Real participant, screen reader and physical-device checks remain open.
- Cost. Vercel billing returned 404 Costs not found. Monthly total and headroom under USD 400 are unknown. [Binance.US exchange information](https://api.binance.us/api/v3/exchangeInfo?symbol=BTCUSD) reported 6,000 request weight per minute. No feed, plan or provider changes.

## Release hold

Access isolation, fresh prices with delivered alerts and Q1–Q4 responses from a real participant remain open. No push, merge, deployment or restart without owner approval.

Keep live demo sample-only. Switch off manually by the end of 8 January 2027 or earlier if real access is found. Confirm timezone, fee rate, entry and rounding before Task 4. Privately verify the roster and individual access before enforcement.
