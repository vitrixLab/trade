# Claude handoff — PR #141 surgical updates under v4

**Updated 30 December 2026 · Local Tasks 1–3 · Stop before Task 4**

> The owner-approved combined findings of 30 December supersede earlier recommendations and disagreements. This is the local working copy. The published handoff at `3b258b2` records the previous policy. PR #141 and the deployed site have not received these local changes.

## Approved decisions

- Keep the live QA sample option through 8 January 2027, sample data only. The local change interprets this as the end of 8 January in Taipei. Default off. The deployed baseline has no automatic cutoff. **Remember to turn it off.** Escalate earlier if real member data or actions become reachable. Do not edit hosted settings or deploy without authorization.
- Full individual expiring grants for the owner, boss, pilot users and trusted reviewers. Prepare a private roster before provisioning. Workspace invitations, Google authentication and shared identities do not confer the grant. Grant owner and boss first and verify them before enabling enforcement.
- Record exit reason separately. A target exit with positive net after fees is Won, zero is Break-even and negative is Lost. A stop exit is Lost. Warn when the target cannot cover fees and allow saving if otherwise valid. Use the observed fill for a gap through a stop. Ambiguous ordering is Unknown. Exclude Unknown and cancelled plans from resolved totals. These are future Task 4 requirements only.
- F11 activity 503 and F12 photo 502 were observed on 29 December. Causes remain unknown. Preserve fallbacks. Defer F3/F8.
- Keep three gates separate. Access needs a demo-off candidate and direct API tests. Price reliability needs verified fresh data, an isolated alert and known costs. Usability needs a real participant to answer Q1–Q4, with Q1 asked before mentioning trading and the answer recorded verbatim.

No live account changes, messages, expenses, commits, pushes, merges or deployments are authorized by this document.

## Follow-up audit — six corrections checked against source

The QA login may display a sample profile. Neither that session nor an ungranted sign-in should open protected features. A demo-on build is never the release candidate.

| # | Verdict | Evidence and correction |
|---|---|---|
| 1 | Confirmed in source and historical QA. Current live state unknown. | The repository is public. [QA report](https://github.com/vitrixLab/trade/blob/d0f70c93df063f178646e6562fe14d222c78b84e/QA_REPORT.md), [demo configuration](https://github.com/vitrixLab/trade/blob/d0f70c93df063f178646e6562fe14d222c78b84e/frontend/lib/qa-demo.mjs), [login](https://github.com/vitrixLab/trade/blob/d0f70c93df063f178646e6562fe14d222c78b84e/frontend/app/login/page.tsx) and [session reader](https://github.com/vitrixLab/trade/blob/d0f70c93df063f178646e6562fe14d222c78b84e/frontend/lib/server-access.ts) show why deployment configuration matters. A merge alone cannot prove containment. After separate owner approval, an authorized operator should disable the demo on the live deployment, verify the effective build, test previously issued demo sessions and confirm public pages and real sign-in remain available. No live steps during this audit. |
| 2 | Confirmed rollout risk. | [Accounts](https://github.com/vitrixLab/trade/blob/d0f70c93df063f178646e6562fe14d222c78b84e/backend/app/db/accounts.py) has no general grants. [Site initialization](https://github.com/vitrixLab/trade/blob/d0f70c93df063f178646e6562fe14d222c78b84e/backend/pa_site.py#L416) creates tables, not owner grants. Enforcing an empty grant set would exclude all legitimate members. Use the release sequence below. |
| 3 | Wrong as a comparison of the same feed. Timing concern confirmed. | [Example service](https://github.com/vitrixLab/trade/blob/d0f70c93df063f178646e6562fe14d222c78b84e/backend/trade-collector.service#L10) runs spot collection every 300 seconds. [Closed candle ingestion](https://github.com/vitrixLab/trade/blob/d0f70c93df063f178646e6562fe14d222c78b84e/backend/app/market_data.py#L477) is separate. Neither proves a live schedule. Validate the proposed 120-second limit against final candle availability, including publication lag. |
| 4 | Confirmed policy gap. | [Pilot route](https://github.com/vitrixLab/trade/blob/d0f70c93df063f178646e6562fe14d222c78b84e/frontend/app/api/paper-trades/route.ts) checks pilot eligibility and uses a server credential. [Research history](https://github.com/vitrixLab/trade/blob/d0f70c93df063f178646e6562fe14d222c78b84e/backend/app/api/v1/endpoints/ai_research.py#L141) scopes mock records to the research subject. That does not establish personal ownership by the browser user. Require both the individual grant and the existing pilot permission. Preserve history. Never broaden access or migrate it into personal records implicitly. |
| 5 | Confirmed regression risk. | [Workspace checks](https://github.com/vitrixLab/trade/blob/d0f70c93df063f178646e6562fe14d222c78b84e/backend/app/api/v1/endpoints/workspace_plans.py#L47) use active membership and roles. [Invitation acceptance](https://github.com/vitrixLab/trade/blob/d0f70c93df063f178646e6562fe14d222c78b84e/backend/app/api/v1/endpoints/workspace_plans.py#L381) verifies the recipient before membership exists. Provision trusted reviewers individually before enforcing the grant alongside the existing workspace role. A reviewer role alone must never unlock the member dashboard, Approvals product pages or Finance Research+. |
| 6 | Wrong for PR #141. | GitHub still reports application head `d0f70c9`. [ae411a6](https://github.com/vitrixLab/trade/commit/ae411a6f7770d9fedc7c717b94228d212f0a3f74) was the first handoff commit on `docs/141-claude-handoff-v4`. Its only diff from the PR was this file. Keep the application pin and recheck the PR before editing. |

### Future release sequence — requires approval

1. Rehearse in isolation. Add the grant table and management command before turning on enforcement. Keep new restricted surfaces closed. Confirm schema compatibility, operator recovery and dry-run impact.
2. Only with approval, provision separate, expiring grants for the owner and boss against verified identities. Never include their details in a PR or report.
3. Verify both identities independently through the new policy in a protected test environment. Verify expiry, denial and revocation with synthetic users. Provision verified pilot users and trusted reviewers individually. Verify pilot history and team boundaries.
4. Enable enforcement only after both authorized users pass. Verify the deployed revision, protected routes, backend checks, public pages and current sessions. If verification fails, keep restricted surfaces closed and recover via the operator path. Never restore broad demo access as a fallback.

## Scope and source of truth

- The owner directive v4 (local reference `docs/claude/codex-handoff-trade-v4.md`) supersedes earlier demo policy. The Codex audit (local reference `docs/codex/pr-141-audit-and-handoff-v4.md`) supplies evidence and proposals. Where proposals differ from v4, surface the decision to the owner.
- [PR #141](https://github.com/vitrixLab/trade/pull/141) was open at [d0f70c9](https://github.com/vitrixLab/trade/commit/d0f70c93df063f178646e6562fe14d222c78b84e), targeting `qa/fe-localhost-eye-test-v2` at `1f1637596e36f18e0abd1dd8ee833fef4dc4f27d`. All eight reported checks passed. Application changes ended at `b033670`. The later changes concern evidence, reporting and tests.
- The [QA report](https://github.com/vitrixLab/trade/blob/d0f70c93df063f178646e6562fe14d222c78b84e/QA_REPORT.md) documents the old policy. Some green tests explicitly **require** demo access to member pages. They must change alongside the policy.
- The original checkout was on unrelated commit `a570ff0` with unrelated edits. These local handoffs may be untracked. Read them before entering another worktree. Do not stash, reset, overwrite or include anyone else's files.
- One developer. USD 400 total monthly ceiling. Practice money only. No payment integration, AI-generated prices, real orders, site redesign or new infrastructure in this pass.

## 0. Establish a reproducible baseline

From the repository root, run these PowerShell checks before editing. If the head changed, review the intervening diff and revise the file map below before applying it. If the remote base moved, reassess integration risk without merging it into the candidate.

```powershell
$pr = gh pr view 141 -R vitrixLab/trade --json state,headRefOid,headRefName,baseRefName,baseRefOid | ConvertFrom-Json
if ($pr.state -ne 'OPEN' -or $pr.baseRefName -ne 'qa/fe-localhost-eye-test-v2') { throw 'Recheck PR scope' }
git status --short --branch
git fetch origin refs/pull/141/head
if ($LASTEXITCODE -ne 0) { throw 'Could not obtain candidate' }
$tip = git rev-parse FETCH_HEAD
if ($tip -ne $pr.headRefOid -or $tip -ne 'd0f70c93df063f178646e6562fe14d222c78b84e') { throw 'Reconcile changed head first' }
git worktree add -b review/141-v4-local ../trade-141-v4-local $tip
if ($LASTEXITCODE -ne 0) { throw 'Choose an unused branch and worktree path' }
Set-Location ../trade-141-v4-local
git log -5 --oneline
git diff --name-status b033670 HEAD
```

Read applicable repository instructions, including `frontend/AGENTS.md`, before touching code. Use disposable local databases, synthetic identities and isolated ports. Preserve the running eye-test services. Keep secrets, session cookies, account details, private logs and database exports out of reports.

## 1. Finish the inventory before modifying behavior

Confirm the following against the current tip. Return a compact table with capability, state, enforcement point, storage and missing evidence. Distinguish a source finding from a live observation.

| Surface | Confirmed at the audited head | What to trace |
|---|---|---|
| Google | A verified sign-in establishes a user session. Finance Research+ accepts this role when enabled. Dashboard and Approvals also require completed setup, which ordinary users can do themselves. | [Account endpoints](https://github.com/vitrixLab/trade/blob/d0f70c93df063f178646e6562fe14d222c78b84e/backend/app/api/v1/endpoints/account.py), [session reader](https://github.com/vitrixLab/trade/blob/d0f70c93df063f178646e6562fe14d222c78b84e/frontend/lib/server-access.ts), [route policy](https://github.com/vitrixLab/trade/blob/d0f70c93df063f178646e6562fe14d222c78b84e/frontend/lib/access.ts) |
| Beta and demo | Everyone using the same active beta code resolves to one subject and account. QA display cookies and the separate backend test account are different mechanisms. None establishes personal eligibility. | [QA handler](https://github.com/vitrixLab/trade/blob/d0f70c93df063f178646e6562fe14d222c78b84e/frontend/app/api/qa-demo/route.ts), [host policy](https://github.com/vitrixLab/trade/blob/d0f70c93df063f178646e6562fe14d222c78b84e/frontend/lib/qa-demo.mjs), [account tables](https://github.com/vitrixLab/trade/blob/d0f70c93df063f178646e6562fe14d222c78b84e/backend/app/db/accounts.py) |
| Existing permissions | Workspace membership, blog paid access, pilot permission and Finance feature flag serve distinct purposes. | [Workspace checks](https://github.com/vitrixLab/trade/blob/d0f70c93df063f178646e6562fe14d222c78b84e/backend/app/api/v1/endpoints/workspace_plans.py), [blog API](https://github.com/vitrixLab/trade/blob/d0f70c93df063f178646e6562fe14d222c78b84e/backend/app/api/v1/endpoints/blog.py) |
| Practice | Pair choice and charts exist. Custom entry and personal lifecycle are missing. Tab examples use sessionStorage. Pilot BTC analysis is persisted separately. There is no confirmed background journal closer. | [Journal](https://github.com/vitrixLab/trade/blob/d0f70c93df063f178646e6562fe14d222c78b84e/frontend/app/paper-research.tsx), [scenarios](https://github.com/vitrixLab/trade/blob/d0f70c93df063f178646e6562fe14d222c78b84e/frontend/lib/paper-scenario.ts), [research records](https://github.com/vitrixLab/trade/blob/d0f70c93df063f178646e6562fe14d222c78b84e/backend/app/db/research.py), [evidence ticket](https://github.com/vitrixLab/trade/blob/d0f70c93df063f178646e6562fe14d222c78b84e/frontend/app/evidence/ticket.tsx) |
| Collection | Spot collection, historical candle ingestion and research snapshots are distinct paths. Deployed schedule, continuity and cost remain unverified. | [Collector](https://github.com/vitrixLab/trade/blob/d0f70c93df063f178646e6562fe14d222c78b84e/backend/app/market_data.py), [research snapshots](https://github.com/vitrixLab/trade/blob/d0f70c93df063f178646e6562fe14d222c78b84e/frontend/lib/analysis-market.ts), [collection reader](https://github.com/vitrixLab/trade/blob/d0f70c93df063f178646e6562fe14d222c78b84e/frontend/lib/collection-server.ts) |

Do not repurpose mock research records as open positions. Preserve the evidence ticket's independent approval workflow.

## 2. F1 — close member access before merge

### 2A. Write the failing cases first

Use [online demo tests](https://github.com/vitrixLab/trade/blob/d0f70c93df063f178646e6562fe14d222c78b84e/frontend/qa-v2/online-demo.spec.ts). At the pinned head, inspect the empty POST case near line 10, positive page assertions around lines 77–90 and the dashboard return path around line 140. Change only the expectations invalidated by v4. Preserve host, origin, cookie, logout, forged marker and API isolation checks. Keep the sample login available for public simulations.

| Caller | Public simulations and shared quotes | Dashboard, Approvals and enabled Finance Research+ | Personal records |
|---|---|---|---|
| Anonymous or demo | Allowed | Denied | Denied |
| Google without entitlement, including self-created workspace | Allowed | Denied | Denied |
| Shared beta or test identity | Allowed | Denied | Denied |
| Valid individual invite or verified paid grant | Allowed | Allowed subject to remaining setup and feature rules | Own records only |
| Expired or revoked grant, including an existing session | Allowed | Denied on next protected request | Denied |
| Grant service unavailable or field absent | Preserve public access | Fail closed without looping | Denied |

Run the positive cases with **two distinct synthetic people**. Verify a different user's identifiers cannot grant access. Keep legitimate team permissions scoped to their workspace. Include Finance disabled, account setup incomplete, exact expiry, revocation across tabs, sign-out and reauthentication. Do not build a new personal trade API merely to test this matrix.

### Required regression tests — specifications, not executed results

- **Direct backend requests.** Against an isolated FastAPI test application, bypass the frontend and exercise real protected reads and writes with anonymous, uninvited, valid, expired, revoked and unrelated synthetic callers. Assert no protected payload or mutation on denial. Verify origin checks independently of authorization. Repeat through the frontend and distinguish a public session response from a grant. Extend [account tests](https://github.com/vitrixLab/trade/blob/d0f70c93df063f178646e6562fe14d222c78b84e/backend/tests/test_account.py) and [workspace tests](https://github.com/vitrixLab/trade/blob/d0f70c93df063f178646e6562fe14d222c78b84e/backend/tests/test_workspace_plans.py).
- **Concurrent claims.** Use separate database sessions and a synchronization barrier. Race two identities for one invitation, then race two valid sessions of the intended recipient. Only the bound recipient can win. Commit one consumption and one grant atomically. Reject or safely replay retries without another grant. Verify final rows and rollback on an injected failure. For operator-only grants, test concurrent duplicate grants and the existing workspace invitation path instead of inventing a public redemption endpoint.
- **Similar identities.** Try a different verified subject with a look-alike address, plus alias or altered domain, and a client-supplied matching email. Reject unauthorized claims without consuming the invitation. Verify the intended identity can still claim once. Do not assume address aliases prove identity. Test expiry and revocation during redemption.
- **Policy boundaries.** Cover pilot-only, app-only, both and neither for mock history and generation. App access alone never authorizes pilot calls. Cover invited workspace reviewers without app grants before and after acceptance, role removal, unrelated workspaces and active app members without workspace membership. Only a granted pilot may access pilot history. Require an individual grant plus the applicable workspace role for team reviews.

### 2B. Add the smallest owner-controlled grant mechanism

1. Reuse the existing authenticated user ID. Model individual invited or paid access with expiry and revocation. Prefer an additive table in [accounts.py](https://github.com/vitrixLab/trade/blob/d0f70c93df063f178646e6562fe14d222c78b84e/backend/app/db/accounts.py) and one reusable authorization function. Avoid broad changes to authentication, roles and existing schemas.
2. Check [deployment initialization](https://github.com/vitrixLab/trade/blob/d0f70c93df063f178646e6562fe14d222c78b84e/backend/pa_site.py) and test both an empty database and a populated disposable copy. A missing table or failed lookup must never imply access. No blanket grant or automatic transfer of shared beta history.
3. Provide a local owner-operated command with preview, grant, inspect and revoke. Prefer a verified, individually bound account. If using a pre-sign-in invite, require an expiring single-use claim bound to the intended verified identity. Never use a reusable shared credential. Keep routine commands idempotent and restrict operator access. No new public administration page.
4. Give the owner an aggregate dry run of accounts losing access, grouped by cause. Keep any necessary individual reconciliation in the authorized account system. Do not disclose identifiers here. Prepare separate owner and reviewer onboarding steps. **Do not issue real invitations.**
5. Resolve entitlement on the server for each protected request. Expose only the minimum state needed by the frontend. Authentication, logout, account and recovery flows must remain usable without a grant. Keep the existing workspace role checks, origin checks and AI pilot restrictions. Do not make every call to `active_session` require membership.

### 2C. Apply the policy consistently

- [server-access.ts](https://github.com/vitrixLab/trade/blob/d0f70c93df063f178646e6562fe14d222c78b84e/frontend/lib/server-access.ts) and [access.ts](https://github.com/vitrixLab/trade/blob/d0f70c93df063f178646e6562fe14d222c78b84e/frontend/lib/access.ts) govern server redirects and navigation. Derive permission from the verified session response. Require the Finance flag **and** entitlement. Keep setup requirements explicit. A demo cookie, flag, email from the browser or page visibility cannot authorize a request.
- **Redirect regression.** [Login](https://github.com/vitrixLab/trade/blob/d0f70c93df063f178646e6562fe14d222c78b84e/frontend/app/login/page.tsx) currently redirects non-public callers to the requested destination. If a denied demo is sent back to login with the same protected destination, the pages can loop. Give denied callers a safe terminal page and an explicit way to switch accounts. Test demo → restricted deep link, invited login return, uninvited login return and expired access with a redirect limit.
- Review [account panel](https://github.com/vitrixLab/trade/blob/d0f70c93df063f178646e6562fe14d222c78b84e/frontend/app/account/account-panel.tsx), [site header](https://github.com/vitrixLab/trade/blob/d0f70c93df063f178646e6562fe14d222c78b84e/frontend/app/site-header.tsx), [media menu](https://github.com/vitrixLab/trade/blob/d0f70c93df063f178646e6562fe14d222c78b84e/frontend/app/media-menu.tsx), [privacy](https://github.com/vitrixLab/trade/blob/d0f70c93df063f178646e6562fe14d222c78b84e/frontend/app/privacy/page.tsx) and [home](https://github.com/vitrixLab/trade/blob/d0f70c93df063f178646e6562fe14d222c78b84e/frontend/app/page.tsx). Ensure real sign-in remains reachable when demo mode is enabled. Keep the signed-in profile first and workspace setup on demand. Explain sample versus personal access accurately.
- Exercise `/dashboard`, `/dashboard/sample`, `/dashboard/sample/source`, `/approvals`, `/approvals/estimate`, Finance root, article list, detail and global markets. Inspect [section routing](https://github.com/vitrixLab/trade/blob/d0f70c93df063f178646e6562fe14d222c78b84e/frontend/app/[section]/page.tsx), [Finance shell](https://github.com/vitrixLab/trade/blob/d0f70c93df063f178646e6562fe14d222c78b84e/frontend/app/finance-research-plus/shell.tsx), metadata and [index API](https://github.com/vitrixLab/trade/blob/d0f70c93df063f178646e6562fe14d222c78b84e/frontend/app/api/market/indexes/route.ts). Verify direct requests, prefetched payloads and responses after logout.
- Inspect the compiled client graph for protected content, especially [stocks](https://github.com/vitrixLab/trade/blob/d0f70c93df063f178646e6562fe14d222c78b84e/frontend/app/finance-research-plus/global-markets/stocks.tsx), imported datasets and sample fixtures. Identify what is actually restricted before moving data. Load restricted material behind server checks, avoid shared caching and test that anonymous HTML, browser payloads and public bundles omit it.
- Public regression boundary: keep prices, collection, activity, candles and [pair-analysis GET](https://github.com/vitrixLab/trade/blob/d0f70c93df063f178646e6562fe14d222c78b84e/frontend/app/api/pair-analysis/route.ts) usable. Preserve separate pilot authorization for pair-analysis POST and [paper analysis history](https://github.com/vitrixLab/trade/blob/d0f70c93df063f178646e6562fe14d222c78b84e/frontend/app/api/paper-trades/route.ts). Never apply a blanket market API restriction.

**Exit evidence:** show the access matrix before and after, diff scope, database compatibility, no redirect loop, owner dry-run results using synthetic data and negative tests for direct access.

## 3. F10 — distinguish stale observations from a broken collector

1. Historical QA reported **5 December for gold and 4 December for EUR**. Recheck source observation time, retrieval time, persisted row, published snapshot, API response and browser display separately. Give timestamps in UTC. Do not infer the failure from a dated screenshot.
2. Compare [collector service](https://github.com/vitrixLab/trade/blob/d0f70c93df063f178646e6562fe14d222c78b84e/backend/trade-collector.service), [task definitions](https://github.com/vitrixLab/trade/blob/d0f70c93df063f178646e6562fe14d222c78b84e/backend/app/tasks/data_tasks.py), storage configuration, `observations.sqlite` and `latest.json`. The 300-second command is a repository example. It does not prove deployment or a recurring candle job. Inspect authorized read-only schedule, last success, sanitized failure class, disk and provider evidence. If unavailable, mark it unknown and state exactly which evidence is missing.
3. Compare [collection warnings](https://github.com/vitrixLab/trade/blob/d0f70c93df063f178646e6562fe14d222c78b84e/frontend/app/quote-freshness.tsx), [session clock rules](https://github.com/vitrixLab/trade/blob/d0f70c93df063f178646e6562fe14d222c78b84e/frontend/lib/quote-age.ts) and research snapshot limits. Collection defaults are 15 minutes for gold with session adjustments and six days for EUR. Research acceptance is three days, five days and one hour for gold, EUR and crypto respectively. These are display or analysis rules. Propose separate execution rules.
4. Reuse existing ingestion. Localize a fix only where evidence supports it. Prepare an isolated failure and recovery test using an injected provider failure and a recording alert sink. Verify last-good data survives, repeated failures are deduplicated, stale data remains labelled, recovery clears the alert and logs contain no secrets. Do not send real alerts, start extra schedulers or change production.
5. Preserve F11 activity and F12 image fallbacks. Record reproducible issues separately. Retain F2, F4–F7 and F9 regression tests. Leave F3 and F8 deferred.

| Market | Current evidence | Proposal pending verification |
|---|---|---|
| BTC/USD | Binance.US closed candles available through `ingest_bars` | First candidate. Test contiguous one-minute closed bars and a 120-second maximum age at save. Confirm rate limits, coverage, continuity and costs. |
| ETH/USD | Same backfill capability | View-only during first pilot. |
| SOL, XRP, DOGE, ADA, BNB, BCH, LTC, LINK, AVAX, DOT, XLM, HBAR against USD | Last trades in collector | View-only. Samples can miss touches. |
| XAU/USD | Gold API spot | View-only. Separate closures from missing observations. |
| EUR/USD | ECB via Frankfurter daily reference | View-only. No intraday ordering. |

For view-only markets record the actual observation cadence or mark it unknown. No execution age is approved. Do not fill missing intervals with AI or silently substitute a different venue.

### BTC timing acceptance test

For the proposed one-minute pilot, test a dedicated final-bar check at least every 60 seconds within provider limits, or a bounded server-side refresh on save. A save-time refresh alone cannot monitor open trades after the browser closes. Require a separate continuity and backfill plan for that phase. Do not speed up unrelated spot collection.

Use an isolated clock and recorded or labelled test fixtures. Measure age from the final interval close in UTC, never from download time. With a proposed inclusive 120-second limit, check 119, 120 and 121 seconds, a delayed publication, an incomplete bar, a missed poll, throttling, timeout and recovery. Reject future or unresolved observations. Show why saving is unavailable. Record actual provider limits and observed lag before approving a cadence. No live scheduling changes.

## Verification and rollback

Use [CI workflow](https://github.com/vitrixLab/trade/blob/d0f70c93df063f178646e6562fe14d222c78b84e/.github/workflows/integration.yml) for the full commands and dependency versions. Work in isolated environments. Do not point tests at real accounts, paid APIs or the active local demo.

- Backend: Python 3.11, disposable SQLite, [account](https://github.com/vitrixLab/trade/blob/d0f70c93df063f178646e6562fe14d222c78b84e/backend/tests/test_account.py), [workspace](https://github.com/vitrixLab/trade/blob/d0f70c93df063f178646e6562fe14d222c78b84e/backend/tests/test_workspace_plans.py), [deployment](https://github.com/vitrixLab/trade/blob/d0f70c93df063f178646e6562fe14d222c78b84e/backend/tests/test_deployment.py), [USD contract](https://github.com/vitrixLab/trade/blob/d0f70c93df063f178646e6562fe14d222c78b84e/backend/tests/test_usd_contract.py) and [market data](https://github.com/vitrixLab/trade/blob/d0f70c93df063f178646e6562fe14d222c78b84e/tests/test_market_data.py) tests. Run both backend and repository test discovery from their respective roots.
- Frontend: Node 24, CI dependencies and test origins. Run backend-origin tests, lint, production build, Chromium integration and QA v2 suites. Include [account](https://github.com/vitrixLab/trade/blob/d0f70c93df063f178646e6562fe14d222c78b84e/frontend/e2e/account.spec.ts), [Finance navigation](https://github.com/vitrixLab/trade/blob/d0f70c93df063f178646e6562fe14d222c78b84e/frontend/qa-v2/finance-navigation.spec.ts), online demo, [freshness](https://github.com/vitrixLab/trade/blob/d0f70c93df063f178646e6562fe14d222c78b84e/frontend/qa-v2/freshness.spec.ts), collection and public journal behavior. Do not weaken denied-case tests to restore green CI.
- Check keyboard access, visible focus, narrow layout, zoom, reduced motion and accessible permission errors on touched screens. Separate automated evidence from human checks.
- Record baseline SHA, changed paths, exact commands, pass/fail counts and skipped checks. Run `git diff --check` and review untracked files. Label uncommitted results as working-tree results. Repeat full CI on the eventual approved commit.
- Keep membership changes separate from collector changes. For rollback, disable protected views safely before restoring an older permissive version. Preserve grant history and market observations. Do not drop tables or deploy a rollback during this task.

## STOP — return a one-page decision brief

Report what changed locally, unresolved blockers, evidence, operating cost delta, current monthly spend if verifiable, and what remains untested. Identify any missing read-only access. No secrets or personal records. No new expenses. No merge recommendation until F1 passes with real individual authorization and public regressions are covered.

Record the following at the STOP before requesting Task 4 approval.

1. The outcome and fee warning rules above are approved. Future replay tests must cover zero net, negative net at target, ambiguous intervals, and a later target after an earlier stop. Never override a settled stop.
2. Approve or amend the proposed BTC/USD source, cadence, maximum age, USD notional, decimal precision and illustrative 0.10% fee per fill. This rate comes from examples and has no approval for execution.
3. Decide first partial interval, entry fill, retry window and treatment of incomplete history. A gap through the stop uses the observed price. Planned closures are not missing data.
4. Confirm the permitted pilot scope and budget. Preserve a future separate branch and PR for persistent trading, server-side chronological evaluation, ownership, cross-site request protections, idempotency, replay and quiet UI. Do not implement these in this pass.


## Local operator notes

Use a disposable database first. From backend run `python -m app.db.accounts` only against an authorized local database to create missing tables. The PythonAnywhere initialization path also creates missing account metadata tables. Neither path grants eligibility automatically.

- `python -m app.grants preview` returns aggregate counts. This cannot identify which ungranted users are trusted. Reconcile with the owner's private roster.
- `python -m app.grants inspect` reads one verified user ID from a hidden prompt.
- `python -m app.grants grant --kind invited --until <ISO-8601-with-offset>` previews the individual grant. Use `revoke` to preview revocation. Mutations require `--apply`. Only an authorized database operator may run these commands. Keep real identifiers out of reports.
- `python -m app.collection_health <snapshot-directory> <symbol> --state <separate-local-state-file> --attempt-seconds <limit> --quote-seconds <limit>` reads the existing snapshot. It emits a sanitized JSON transition on stdout and exits nonzero when unhealthy. Use an independent monitor. No live delivery destination or schedule was configured. Age budgets must reflect trading sessions and holidays before production use.
- Price a bounded refresh on save before adding polling. [Binance.US klines](https://github.com/binance-us/binance-us-api-docs/blob/master/rest-api.md) documents weight 1 per call. The public exchange-info response on 30 December advertised 6,000 request weight per minute. One call per save attempt uses one weight before retries, shared with other traffic. Continuous one-minute checks would total 43,200 calls in 30 days per symbol. No new costs incurred. Provider terms, egress, compute and monitoring costs remain unverified. No execution age is approved.
