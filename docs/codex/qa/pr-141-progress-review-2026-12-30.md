# PR #141 progress review for DeepSeek and Claude

30 December 2026 · Taipei · **Hold release. Stop before Task 4.**

[PR #141](https://github.com/vitrixLab/trade/pull/141) was at [d0f70c9](https://github.com/vitrixLab/trade/tree/d0f70c93df063f178646e6562fe14d222c78b84e) when checked. Compare that baseline with the [earlier handoff](../../claude/claude-handoff-pr-141-surgical-updates-v4.md) and [guest test script](https://github.com/vitrixLab/trade/blob/26b8c38ccbcfc8b92b2b8627832d2cabd8c447b6/docs/codex/qa/test-users.md). The decisions below take precedence over the earlier handoff.

This commit publishes only the report. Implementation and tests remain uncommitted in the separate local worktree on `review/141-v4-local`. GitHub readers can check the baseline and reasoning. Treat local results as reported until you have the working files and test output. No production accounts, settings or application deployments changed during this work.

## Independent review request

DeepSeek and Claude, each review read-only. Return **Ready**, **Fix first** or **Do not use** for proceeding to Task 4. For each finding give severity, claim, confirmed / contradicted / unverified, file and line or test evidence, and the smallest correction or next check. Distinguish missing evidence from a failed test. Omit identities, credentials and account records.

## 1. Inventory and access

The baseline Finance home uses ResearchShell and requirePage. Demo and signed-in access alone were insufficient to establish individual membership. Check which public pages consume shared data before recommending any broader endpoint restriction.

Local Task 2 changes add expiring, revocable personal grants and retain pilot permissions and workspace roles. They separate sample profiles and move Finance datasets out of static client imports. Inspect these paths when the local changes are available.

- Backend grant lifecycle and enforcement — `backend/app/grants.py`, `backend/app/db/accounts.py`, `backend/app/api/v1/endpoints/account.py` and `workspace_plans.py` in the same directory.
- Frontend gates — `frontend/lib/access.ts`, `frontend/lib/server-access.ts`, `frontend/lib/qa-demo.mjs`, `frontend/app/api/qa-demo/route.ts` and `frontend/app/api/market/indexes/route.ts`.
- Check direct API and frontend responses for guests, demo, signed-in users without grants and granted users. Verify expiry, revocation with an existing session, two simultaneous invite claims and similar emails bound to distinct identities. Confirm pilot history and reviewer access still require the appropriate role. Check public pages with demo disabled.

**Release order.** Privately confirm the roster first. Create the grant table, grant the owner and boss individually, verify both independently, then provision approved pilots and trusted reviewers before enforcement. No live grants have been issued by this work.

**QA deadline.** Keep demo sample-only through 8 January 2027 Taipei time. Disable sooner if it reaches real records or actions. The local cutoff at midnight starting 9 January is undeployed. The owner must switch off live demo access by the deadline. Live isolation remains unverified.

## 2. Price reliability

On 30 December the public collection showed 5 December observations for gold and BTC and 4 December for EUR. All three retrieval attempts were dated 5 December. A saved result can contain an old quote.

Task 3 is partial. Local `backend/app/collection_health.py` detected simulated stale data, overdue retrievals and failures, suppressed repeats and signaled recovery while preserving the last good quote. Review `tests/test_market_data.py`. No scheduler or notification delivery was configured. Trace the deployed origin, scheduler, archive and provider responses before naming a cause. Verify delivery and recovery separately.

The example 300-second spot collector and closed-bar backfill are different feeds. Test actual bar age at save and during settlement. One-minute BTC/USD closed bars, a 120-second ceiling and fetching at save remain proposals. A save-time request alone cannot settle open plans. Keep daily references and spot-only markets view-only. No new spend was incurred. Existing costs and capacity under the USD 400 monthly ceiling remain unknown.

## 3. Local verification and gaps

| Area | Reported result | Remaining check |
|---|---|---|
| Python | 118 backend and 16 repository tests passed | Reproduce against the local diff including new files |
| Frontend | Build rcMHQIqjgjAN4Ot2vo6BQ, targeted login lint, 5 origin checks, pilot proxy checks, 13 QA browser tests and 32 selected integration tests passed | Isolated API used port 18012. A two-tab Google test refreshed the challenge after closing tab two. Simultaneous sign-in remains open |
| Windows C++ | 48 of 54 passed. Six HasherTests failed. OpenSSL was absent and the test build mapped timegm to _mkgmtime | Rerun with the expected dependencies before attributing the failures. No engine edits |
| Local browser | Port 3000 returned HTTP 500 for one stylesheet and two scripts. Isolated port 13019 loaded home, login and collection cleanly | Port 3000 was left running. Diagnose its asset failures before sign-off |
| Guest flow | At 320px keyboard navigation opened the menu and touch reached team review. Neither decision was preselected and a reason alone could not submit | Main action still leads to team review. Collect a real participant's Q1–Q4 answers, recording Q1 verbatim before mentioning trading. Check screen readers, zoom, contrast and devices |

## 4. Decisions for later work

Persistent trading and the broader redesign remain deferred. Warn when a target cannot cover both fees without blocking the plan. Display the exit reason separately. A target is Won only for positive net profit, Break-even at zero and Lost below zero. A stop is Lost. Use the observed fill through a gap. Preserve the earliest exit and test that a later target cannot override a stop. Mark ambiguous order Unknown. Exclude Unknown and cancelled trades from resolved totals.

Confirm the fee rate, entry and rounding rules before implementation. The example 0.10% per fill is provisional. Identify any remaining blockers before recommending development resume.
