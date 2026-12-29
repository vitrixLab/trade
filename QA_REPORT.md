# Trade Analysis live QA · 29 December 2026

## Scope and provenance

AAP V1.2.2 audit record `TRADE-LIVE-20261229` · revision 1 · owner review pending. Each finding below applies to the live baseline. Fix references identify the local retest revision history. This is an automated assessment against WCAG 2.2 AA targets. No human approval or conformance claim is implied.

- Source authority — owner-provided Claude handoff `docs/claude/codex-handoff-trade-live-qa.md`, F1–F8 and test plan. F9 arose during execution.
- Live baseline — Vercel resolved [production](https://trade.thekeithhopkins.com/) to deployment `dpl_46XVoXdKrCefBMraxzomohnQisoA`, repo `vitrixLab/trade`, branch `qa/fe-localhost-eye-test-v2`, [1f16375](https://github.com/vitrixLab/trade/commit/1f1637596e36f18e0abd1dd8ee833fef4dc4f27d). GitHub branch head matched.
- Candidate — `57ce5f1bd2548166feac615b10630bf25b547db4`. All fixes below were tested locally. No merge or production deployment.
- Operator — OpenAI Codex, GPT-6, Codex CLI 0.176.0. Three offline agents handled home, privacy and metadata. Coordinator ran browser checks. The coordinator also authored F9. Independent human verification remains open.
- Method — sequential Chromium sessions, one live browser at a time, same-origin requests queued at least 1.02 seconds apart. No 429 observed. External resources, fonts, media and images were blocked on live runs. Live checks used the QA fixture and disposable browser state. Only empty sample session creation and deletion requests were allowed as writes. No member publication, real keys, paid generation or real account changes.

## Findings and verification

| ID · severity | Page and reproduction | Expected and observed on baseline | Principle | Result and evidence |
|---|---|---|---|---|
| F1 · P1 candidate | /login → submit the sample form, reload /account, sign out | Credentials must remain local with no member privileges. POST /api/qa-demo returned 200 with no body. GET returned sample identity. Session marker had HttpOnly, Secure and SameSite=Lax. DELETE returned 204. | Session isolation | Passed for the sample flow. The browser compares the fields. The server issues a display cookie, so this is not authentication. No workspace memberships. See frontend/app/api/qa-demo/route.ts and frontend/qa-v2/online-demo.spec.ts. |
| F2 · P1 | Compare /login with /privacy | Explain both the local check and server cookie at sign-in. The login omitted the cookie and privacy did not distinguish the two flows. | Informed consent and clear instructions | Fixed dfd24ae. The button now references the note. Privacy separates sample and member storage. Verified by online-demo.spec.ts and source comparison. |
| F3 · P2 | Open /privacy and /accessibility as a guest | Visitors need a reachable reporting channel. Both rely on a workspace administrator. | Accessible support | Blocked on owner contact. See each page's contact text. No address invented. |
| F4 · P2 | Open / at phone width and read the gold quote | The sample label should stay with each price. The Dec 4 bid and ask had only a section-level synthetic label. | Financial clarity | Fixed c26f276. Sample bid and Sample ask now accompany the unchanged $3,500.990 and $3,501.010. Verified at 320px in qa-v2/home.spec.ts. |
| F5 · P2 | Open / in a fresh browser and revisit after reviewing /research | Avoid implying prior activity. Live heading read “Since your last review” on a first visit. | Recognition and accurate state | Fixed 6f2143a. Start your review changes with browser progress. Fresh and completed states passed in qa-v2/home.spec.ts. Intermediate wording checked in source. |
| F6 · P3 | Compare /privacy with /api-tester | Instructions should match the button. Privacy said Run. Market button said Send request. | Consistent identification | Fixed 23c5744. Verified Send request and Test key against api-tester-client.tsx. No keys submitted. |
| F7 · P3 | Compare description tags on the nine handoff pages | Each route should describe its task. All inherited the same description. | Discoverability | Fixed 1f7d2e4. e2e/page-descriptions.spec.ts checked nine distinct nonempty descriptions and route URLs. |
| F8 · P3 | Expand Team pilot terms on /workspace | Visitors need a next step after USD 49 per workspace. The disclosure ends after the quote. | Task completion | Blocked on owner destination. See frontend/app/workspace/page.tsx. |
| F9 · P2 | Open /workspace?status=pending and enter only a reason | Require a deliberate decision. Approve was already checked and a reason alone enabled recording. | Error prevention | Fixed 57ce5f1. Both opening and discarding leave the choice blank. A reason alone keeps submission disabled. Explicit approval and rejection passed in micro-navigation.spec.ts and team-workspace.spec.ts. |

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
- Manual inspection of the local 320px home and workspace screenshots showed wrapped navigation and readable quote labels. All 12 local pages fit 320px. Live home measured 323px with fonts blocked. A CSS 200% enlargement measured 1444px on a 1280px viewport once, then 1280px on repeat. Local 640px reflow fit. Browser-native 200% zoom and the cause of the transient difference remain unverified (1.4.4, 1.4.10).
- Keyboard and focus checks covered skip, menu, chart, back navigation and draft discard. Disabled submission, error text, status regions, focus and reduced motion were exercised. Full keyboard-only journeys, duplicate ticker announcements, exhaustive contrast and target size checks, and screen reader output remain unverified (2.1.1, 2.4.7, 2.5.8, 4.1.3).

## Local checks

From frontend with the repository's test dependencies and an isolated API fixture, lint, TypeScript no-emit and five origin tests passed. The default Turbopack build could not resolve linked dependencies outside the worktree. The production Webpack build passed. Port 18000 was occupied, so a disposable Playwright configuration used 18729 and a temporary SQLite database.

- npm run test:integration — 139 passed, 15 skipped. The same suite with FINANCE_RESEARCH_PILOT=1 on chart-loading, finance-research, global-charts and micro-navigation passed 27 tests, including all 14 skipped pilot cases. Counts overlap.
- npm run test:qa-v2 — 7 passed, including the sample form, cookie and navigation checks.
- The remaining skipped case requires two seeded paper-review accounts on a separate loopback fixture. No claim of two-account verification.

## Owner decisions

1. Which public support address or form should guests use for accessibility and privacy requests?
2. Where should the pilot inquiry link send interested teams?
3. Should the publicly visible QA sample remain available after the demo phase? This change preserves the current owner-approved sample flow.
4. Who owns refreshing the gold and EUR collector, and what freshness thresholds should the product promise?
