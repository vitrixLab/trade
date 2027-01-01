# Trade Analysis live QA · 29 December 2026

[Jump to the owner follow-up, permission matrix and F10–F12 evidence](#owner-review-follow-up--revision-3)

## Scope and provenance

AAP V1.2.2 audit record `TRADE-LIVE-20261229` · revision 3 · owner review pending. Each finding below applies to the live baseline. Fix references identify the local retest revision history. This is an automated assessment against WCAG 2.2 AA targets. No human approval or conformance claim is implied.

- Source authority — owner-provided Claude handoff `docs/claude/codex-handoff-trade-live-qa.md`, F1–F8 and test plan. F9 arose during execution. F10–F12 and the F1 retest follow the owner’s review instructions.
- Live baseline — Vercel resolved [production](https://trade.thekeithhopkins.com/) to deployment `dpl_46XVoXdKrCefBMraxzomohnQisoA`, repo `vitrixLab/trade`, branch `qa/fe-localhost-eye-test-v2`, [1f16375](https://github.com/vitrixLab/trade/commit/1f1637596e36f18e0abd1dd8ee833fef4dc4f27d). GitHub branch head matched.
- Candidate — [PR #141](https://github.com/vitrixLab/trade/pull/141), application revision [b033670](https://github.com/vitrixLab/trade/commit/b033670de53ff263ddbcc1249e560327a3b73c01). The PR head includes the report and updated screenshot. Final test evidence is recorded in the PR against the exact head SHA. No merge or deployment.
- Operator — OpenAI Codex, GPT-6, Codex CLI 0.176.0. Three offline agents handled home, privacy and metadata. Coordinator ran browser checks. The coordinator also authored F9. An independent agent retested F9. Human verification remains open.
- Method — sequential Chromium sessions, one live browser at a time, same-origin requests queued at least 1.02 seconds apart. No 429 observed. External resources, fonts, media and images were blocked on live runs. Live checks used the QA fixture and disposable browser state. Only empty sample session creation and deletion requests were allowed as writes. No member publication, real keys, paid generation or real account changes.

## Findings and verification

| ID · severity | Page and reproduction | Expected and observed on baseline | Principle | Result and evidence |
|---|---|---|---|---|
| F1 · P1 candidate | /login → submit the sample form, reload /account, sign out | Credentials must remain local with no member privileges. POST /api/qa-demo returned 200 with no body. GET returned sample identity. Session marker had HttpOnly, Secure and SameSite=Lax. DELETE returned 204. | Session isolation | Reopened. See the revision 3 permission matrix. The browser compares the fields. The server issues a display cookie, so this is not authentication. No workspace memberships. See frontend/app/api/qa-demo/route.ts and frontend/qa-v2/online-demo.spec.ts. |
| F2 · P1 | Compare /login with /privacy | Explain both the local check and server cookie at sign-in. The login omitted the cookie and privacy did not distinguish the two flows. | Informed consent and clear instructions | Fixed dfd24ae. The button now references the note. Privacy separates sample and member storage. Verified by online-demo.spec.ts and source comparison. |
| F3 · P2 | Open /privacy and /accessibility as a guest | Visitors need a reachable reporting channel. Both rely on a workspace administrator. | Accessible support | Blocked on owner contact. See each page's contact text. No address invented. |
| F4 · P2 | Open / at phone width and read the gold quote | The sample label should stay with each price. The Dec 4 bid and ask had only a section-level synthetic label. | Financial clarity | Fixed c26f276. Sample bid and Sample ask now accompany the unchanged $3,500.990 and $3,501.010. Verified at 320px in qa-v2/home.spec.ts. |
| F5 · P2 | Open / in a fresh browser and revisit after reviewing /research | Avoid implying prior activity. Live heading read “Since your last review” on a first visit. | Recognition and accurate state | Fixed 6f2143a. Start your review changes with browser progress. Fresh and completed states passed in qa-v2/home.spec.ts. Intermediate wording checked in source. |
| F6 · P3 | Compare /privacy with /api-tester | Instructions should match the button. Privacy said Run. Market button said Send request. | Consistent identification | Fixed 23c5744. Verified Send request and Test key against api-tester-client.tsx. No keys submitted. |
| F7 · P3 | Compare description tags on the nine handoff pages | Each route should describe its task. All inherited the same description. | Discoverability | Fixed 1f7d2e4. e2e/page-descriptions.spec.ts checked nine distinct nonempty descriptions and route URLs. |
| F8 · P3 | Expand Team pilot terms on /workspace | Visitors need a next step after USD 49 per workspace. The disclosure ends after the quote. | Task completion | Blocked on owner destination. See frontend/app/workspace/page.tsx. |
| F9 · P2 | Open /workspace?status=pending and enter only a reason | Require a deliberate decision. Approve was already checked and a reason alone enabled recording. | Error prevention | Fixed 57ce5f1. Both opening and discarding leave the choice blank. A reason alone keeps submission disabled. Explicit approval and rejection passed in micro-navigation.spec.ts and team-workspace.spec.ts. |
| F10 · P1 | /market/collection → search XAU and EUR | Gold and EUR observations dated December 5 and 4 had timestamps alone. Identify stale quotes and distinguish normal gold closures. | Data freshness | Warning added in 188915b and calendar behavior revised in b033670. Collector health remains unknown. See screenshots and clock tests below. |
| F11 · P2 | /market/collection → inspect /api/market/activity, then refresh | Volume and 24h change should load. Activity returned 503 while collection returned 200. Refresh recovered to 200. | Failure recovery | Open. Intermittent service error, cause unverified. |
| F12 · P3 | /news → inspect the source 5 photo resolver | Expected a usable preview. Resolver returned 502 while news returned 200. | Media resilience | Open. Local fallback passed. Live image and upstream cause unverified. |

## Coverage ledger

Pass means the named behavior was observed in the indicated environment. A failed baseline remains failed on production until reviewed changes ship. Unverified items are not counted as passes.

| Route or flow | Status and evidence |
|---|---|
| / | Live failed F4/F5. Skip to content was first Tab stop with solid focus outline. Two pause buttons, one became Resume after activation. Local home tests passed. |
| /login, /account, /finance-research-plus | Live passed empty submit (two invalid fields), incorrect fixture error, valid login, external next rejected to /account, refresh, sign-out, Back to /login without workspace, signed-out finance redirect. Valid internal next and cross-tab logout passed locally. Session details in F1. |
| /workspace?status=pending and ?status=decided | Live failed F9. Empty reason disabled recording. 601 characters capped at 600. Copy link included the plan identifier. Double-click reached decided with persisted sample approval after reopening. Separate fresh deep link recorded one rejection in history. Exact double-click event count unverified. Local draft submission, filter navigation, discard, reload and review history passed. |
| /research | Live 6H selected, pair changed to EURUSD and pair analysis returned 200. Guest Saved runs disabled. Local paper run, history, keyboard chart and price refresh tests passed. Paid generation not tested by design. |
| /market/collection | Live 16 instruments, page 2, ETH search, alphabetical sort, bookmark and saved-only count 1 passed. Activity returned 503 intermittently and recovered to 200. ADA had no observation on one request. A later response had 16 observations. No missing values were inferred. |
| Market accuracy | Live XAUUSD 3795.149902 at 2026-12-05T21:52:17Z, EURUSD 1.0801 on 2026-12-04 and BTCUSD 48825.95 at 2026-12-29T02:54:59.999Z matched formatted prices and time attributes from the same response. Gold and EUR freshness failed. The old dates originate upstream. Collector scheduling and provider health are unverified. |
| Failure and recovery | Delaying then aborting a collection refresh produced “Storage unavailable. Showing the previous snapshot.” Refresh restored the saved item. Local cold failure and recovery also passed. |
| /evidence/usgold, /evidence and /evidence/[symbol] | Live gold detail returned 200. Local tests passed for gold replay, paused table, keyboard bypass and pair chart mounting. External frame content and provider accessibility unverified. |
| /api-tester | Live market request returned 200. Local empty and failed response tests passed. Custom and provider keys intentionally not tested. |
| /news, /news/[id], /blog, /blog/[slug] | Live lists returned 200. One news photo resolver returned 502. Cause unverified. Local missing-photo fallback, pagination and detail return tests passed. No visual claim about live images. |
| /privacy, /accessibility, /terms, unknown path | Live 200 for notices and terms, 404 for /missing-qa-20261229. F2/F3/F6/F7 apply. |
| /finance-research-plus, /articles and /global-markets under that prefix | Local demo access, pilot filters, article return navigation, chart modes and reduced motion passed. Signed-in production finance content not retested in this run. |
| /dashboard, /dashboard/sample, /approvals | Local sample access tests passed. Live member workflows and transactions not tested. |
| /approvals/estimate, /dashboard/sample/source, /market/source and its detail, evidence sources, finance article detail, community pages, /blog/write and real workspace reviews | No separate live sign-off. Outside named live journeys or require member privileges. No publication or real decisions. |

## Accessibility and visual evidence

- Axe WCAG 2 A/AA, 2.1 AA and 2.2 AA tag scans returned no violations in sampled live home, login, workspace and collection states. The live collection scan ran before cards settled. Local scans on /, /login, /workspace, /market/collection, /research, /evidence/usgold, /api-tester, /news, /blog, /terms, /accessibility and /privacy returned no violations with external requests blocked. This does not certify color contrast across dynamic states.
- Manual inspection of the local 320px home and workspace screenshots showed wrapped navigation and readable quote labels. All 12 local pages fit 320px. Live home measured 323px with fonts blocked. A CSS 200% enlargement measured 1444px on a 1280px viewport once, then 1280px on repeat. Local 640px reflow fit. Native zoom passed on the follow-up below. The cause of the earlier transient difference remains unverified (1.4.4, 1.4.10).
- Keyboard and focus checks covered skip, menu, chart, back navigation and draft discard. Disabled submission, error text, status regions, focus and reduced motion were exercised. Full keyboard-only journeys, duplicate ticker announcements, exhaustive contrast and target size checks, and screen reader output remain unverified (2.1.1, 2.4.7, 2.5.8, 4.1.3).

## Original checks at 57ce5f1

From frontend with the repository's test dependencies and an isolated API fixture, lint, TypeScript no-emit and five origin tests passed. The default Turbopack build could not resolve linked dependencies outside the worktree. The production Webpack build passed. Port 18000 was occupied, so a disposable Playwright configuration used 18729 and a temporary SQLite database.

- npm run test:integration — 139 passed, 15 skipped. The same suite with FINANCE_RESEARCH_PILOT=1 on chart-loading, finance-research, global-charts and micro-navigation passed 27 tests, including all 14 skipped pilot cases. Counts overlap.
- npm run test:qa-v2 — 7 passed, including the sample form, cookie and navigation checks.
- The original run skipped the two-account paper exercise because it requires a separate seeded fixture. See the PR for the final run.

## Owner decisions

1. Which public support address or form should guests use for accessibility and privacy requests?
2. Where should the pilot inquiry link send interested teams?
3. Should the publicly visible QA sample remain available after the demo phase? This change preserves the current owner-approved sample flow.
4. Who owns refreshing the gold and EUR collector, and what freshness thresholds should the product promise?

## Owner review follow-up · revision 3

This supersedes the earlier F1 disposition and enlargement caveat. Revision 2 added the access matrix, warnings and zoom evidence. Revision 3 adjusts the daily reference threshold and gold sessions. The original integration counts above are historical.

### F1 · P1 · reopened · owner decision pending

**An empty same-origin POST creates the sample session without either field.** Browser validation is optional from the server's perspective. Treat the sample and finance content as publicly obtainable. Decide whether Finance Research+ may be public demo content. If access must be restricted to authenticated members, require a member session or a separate server-validated QA identity.

Evidence — [local Playwright test](frontend/qa-v2/online-demo.spec.ts) at `e54ab64` used a clean request context, simulated preview host and the marker returned by the empty POST. No credentials were supplied. Only loopback routes were tested with the marker. The earlier live login demonstrated an empty request body with the normal UI. The permission matrix below describes the local frontend and does not attest to deployed backend configuration or direct API access.

| Request with that cookie | Observed result |
|---|---|
| GET /api/qa-demo, /account | 200, sample profile and empty workspace list |
| GET /dashboard, /dashboard/sample, /dashboard/sample/source, /approvals, /approvals/estimate | 200, sample portfolio, source and planning pages |
| GET /finance-research-plus, its /articles, /articles/fomc-20240918 and /global-markets | 200 with pilot enabled |
| GET /api/market/indexes | 200, demo can request the data endpoint. The status alone does not establish data quality. |
| GET /blog/write | Page reachable, publishing unavailable |
| GET /workspaces/{id}/reviews | Redirect to public /workspace sample queue |
| GET and POST /api/paper-trades | 401 on both, including a same-origin POST with the normal paper action header |
| GET /api/v1 member routes below | All nine returned 404 at the frontend |
| POST /api/v1 member routes below | All seventeen returned 404 at the frontend |

Under `/api/v1`, W denotes `/workspaces/{id}` and P denotes `W/plans/{planId}`. Each method used synthetic identifiers and no member credentials.

- GET — `/auth/session`, `/auth/blog/submissions`, `/orders`, `/positions`, `/transactions`, `/ai/mock-trades`, `W/plans`, `P`, `W/paper/BTCUSD`.
- POST — `/auth/onboarding`, `/auth/logout`, `/auth/blog/recovery`, `/auth/blog/submissions`, `/transaction-plans`, `/ai/research`, `/ai/mock-trades`, `/ai/signal`, `/ai/summarize`, `/ai/chat`, `W/invitations`, `W/invitations/{token}/accept`, `W/plans`, `P/decisions`, `W/evidence`, `W/paper/BTCUSD`, `W/paper/BTCUSD/confirm`.

The 404s agree with the cookie exclusions in [Next rewrites](frontend/next.config.js). Direct backend behavior was inspected only in source. Member handlers use independent session, role and workspace checks. Research APIs use bearer checks with a development fallback. No live elevated actions, real workspace identifiers, publishing or provider generation were attempted. Public sign-in, news, assets, public blog, market and health endpoints are outside the member matrix.

### F9 · independent component verification

A different agent from the author extracted the actual ActionForm at `1f16375` and `57ce5f1`, rendered each in Chromium 159.0.8154.6 with the real planStatus and a local record callback, and tested the same actions. Baseline selected Approve initially and after discard. A reason alone emitted one approval. The corrected form selected neither choice and emitted no record for a reason alone, including after discard. Both versions blocked missing and whitespace reasons, emitted one correct result per deliberate approval or rejection and restored focus on discard. This was a component comparison. Persistence was covered separately by the integration suite.

### F10 · P1 · stale XAU/USD and EUR/USD

At /market/collection, search for XAU or EUR. Old observations showed dates but no explicit warning. A recently successful HTTP response could be mistaken for a current quote. The [warning](frontend/app/quote-freshness.tsx) uses the observation timestamp and a text status. It also appears on the source card and compact collection displays. It does not change the price or invent a new observation.

| Live baseline | Local replay of the same observation |
|---|---|
| ![Gold with only a timestamp](docs/audit/live-qa-141/before10.png) | ![Gold with stale warning](docs/audit/live-qa-141/after10-XAUUSD.png) |
| EUR/USD rate dated 4 December 2026 | ![EUR/USD with stale warning](docs/audit/live-qa-141/after10-EURUSD.png) |

**Configuration** — set `NEXT_PUBLIC_XAU_STALE_MINUTES` (default 15) and `NEXT_PUBLIC_EUR_STALE_MINUTES` (default 8640, or 144 hours) before the frontend build. Positive whole minutes up to 525600 are accepted. Other values revert to defaults. Date-only observations count from midnight UTC. Quote age is checked every 30 seconds. Malformed timestamps display an unknown-age warning.

**EUR/USD** — the [ECB updates reference rates around 16:00 on working days](https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html), excluding [TARGET closing days](https://www.ecb.europa.eu/ecb/contacts/working-hours/html/index.en.html). Six days covers the December 24–29, 2025 and April 2–7, 2026 publication gaps. This fixed limit also applies on ordinary weekdays. It is a display default, not a promise about publication time.

**XAU/USD** — the warning uses [OANDA’s regular XAU/USD hours](https://www.oanda.com/uk-en/trading/hours-of-operation/) as a proxy. New York daily breaks run from 16:59 to 18:05 and the weekend break runs Friday 16:59 to Sunday 18:05. During a break, the UI identifies the last quote and preserves a stale warning if it was already stale at close. Normal age checks resume immediately at reopening. The proxy does not detect provider-specific holidays, early closes or unscheduled outages.

[Clock tests](frontend/qa-v2/freshness.spec.ts) exercise Christmas, Easter, the 144-hour boundary, the old threshold override, daily closures, reopening, both US daylight-saving transitions, invalid timestamps and recovery.

**Collector health — unknown.** A public snapshot read returned HTTP 200. XAU reported saved at 2026-12-05T21:52:21.735Z with provider time 21:52:17Z. EUR reported saved at 2026-12-05T21:52:21.548Z with a December 4 rate. These are the last reported attempts, not a current heartbeat. Scheduler status, logs, later attempts and publication lag are unavailable. The collector owner should compare the latest job result and published snapshot with those timestamps. Crypto supplementation is independent of these two observations.

### F11 · P2 · activity intermittently unavailable · open

Load /market/collection and inspect GET /api/market/activity. Expected volume and 24h change. Observed 503 on initial loads including the evidence capture, followed by 200 on refresh in the earlier session. Collection itself returned 200. Hot rankings and movement filters can be incomplete during a failure. Existing UI provides Refresh. Root cause unverified. Check upstream availability, timeouts and rejected rows before attributing fault. Recovery evidence does not resolve the incident.

### F12 · P3 · news image resolution · open

Open /news with a fresh session. The list returned 200 but a GET to /api/news-photo/5/{id}/resolve returned 502. Expected a usable preview. A local fallback test passed. Live images were blocked for the rate-limited run, so the final rendered photo and upstream cause remain unverified. Check resolver logs for source 5. Avoid publishing signed media paths.

### Live enlargement retest · WCAG 1.4.4 and 1.4.10

DM Sans Variable and Instrument Serif were loaded before measuring the public homepage. At [320px](docs/audit/live-qa-141/native-phone.png) the document measured 320px. Chrome's native tabs zoom API reported 2.0 at [200%](docs/audit/live-qa-141/native-double.png), changing the viewport from 1262 to 631 CSS pixels and device pixel ratio from 1 to 2. Document width was 631px. The earlier page overflow did not reproduce. The ticker track extends within its own clipped region. These checks do not certify the whole site.
