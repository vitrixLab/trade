# How people move through Trade Analysis

QA v2 at `3ac3df2` · 24 December 2026 · [Page inventory](micro-navigation-inventory.md) · [Implementation #124](https://github.com/vitrixLab/trade/issues/124) / [Parent #121](https://github.com/vitrixLab/trade/issues/121) · [Original audit](https://github.com/vitrixLab/trade/blob/86a060b486d9012ae32858c14d2dd008e836cb32/docs/frontend/flow-audit.md)

**Fix browser Back after Skip to content and protect unsent work first.** The strongest example already exists in Market Collection. Opening the BTC source and selecting Market feed restored the query, sort and keyboard focus to the BTC card. Apply that pattern to research, reading and reviews.

## What was checked

The inventory covers 31 Next.js page templates. The automated sample contained 25 guest and nine local member states in Chrome at 360 × 780. It included 760 rendered link instances and 179 buttons across the documents, with shared navigation counted each time. These are observations, not unique destinations or individual successful clicks. Counts vary as data loads.

Every sampled document returned HTTP 200 and exposed one rendered H1 and one main region with the skip target. No horizontal document overflow was detected there. axe-core 4.14.1 reported zero violations for the selected WCAG 2.0, 2.1 and 2.2 A/AA tags at capture time. Dynamic content was sampled about 650 ms after DOM readiness. The news cards arrived later and were checked separately. External browser requests were blocked. No paid generation, broker action, credential test, real decision or article submission was performed.

Separate probes exercised native Back, app return links, disclosure navigation, the loaded news feed and both team filters. Desktop checks at 1280 × 800 covered skip navigation on five routes. The team queues had no editable item. The published community article route was inspected in code. Screen readers, real mobile devices, zoom, other browsers and external embeds need human checks. This review cannot establish WCAG conformance.

## Fix order and evidence

### NAV-01. Browser Back can change the address while leaving the detail page visible

**High · reproduced on two routes in a controlled comparison.** Open the list below, activate Skip to content with Enter, open the first article heading with Enter, then press browser Back. After three seconds the address had returned to the list with #main, but the article heading, document title and body were still the detail view. Repeat without activating Skip and both lists rendered correctly. Focus ended on the document body in all four trials.

| Starting list | Back after Skip | Back without Skip |
|---|---|---|
| /finance-research-plus/articles?topic=Cuts&page=2 | September decision, zero list heading links | Financial Articles, one result |
| /blog?page=2 | Reading the gap between bid and ask, zero list heading links | Research blog, three results |

This is separate from explicit return links. Start at the native #main anchor in `frontend/app/layout.tsx`. Investigate how fragment entries interact with router history. The comparison isolates a trigger, not the underlying cause. Keep Skip available. Prototype moving focus to a programmatically focusable main landmark while avoiding a redundant fragment entry. Preserve direct fragment URLs and ordinary Back and Forward behavior.

**Regression test** Run both variants above at phone and desktop widths. Wait for the detail H1 before going back. Assert the list URL, H1, document title, result count and focused headline together. Repeat with Forward and with a browser refresh. A URL-only test would pass the broken behavior.

### NAV-02. Preserve an unsent review when switching plans

**High · reproduced twice in the public demo.** Start at [Pending](http://127.0.0.1:3000/workspace?status=pending), enter a 15-character reason, select Draft, then use browser Back. The spot gold review returned with zero characters. Following History first also lost the draft. The History jump itself correctly focused the history section.

`frontend/app/workspace/plan-queue.tsx` keys the action form by plan and status. Switching the selected record removes the form that owns its text. The earlier cross-tab refresh fix addresses a different transition.

- Keep the public note and choice per tab, plan and stage. Restore the correct note on return and provide Discard. Clear it on success or reset. Keep text out of URLs and copied links.
- Test Pending → Draft → Back, History → another plan → Back, evidence → Back and two tabs. Confirm a draft never appears on another plan or submits automatically.
- For team decisions, first reproduce with a disposable reviewer and pending plan. Recheck authorization and plan version, isolate by member and workspace, and reject stale submissions. Do not reuse public storage for confidential reasons. See [W3C re-authentication guidance](https://www.w3.org/WAI/WCAG22/Understanding/re-authenticating.html) for the separate session-expiry scenario.

### NAV-03. Give readers a route back to the exact result

**High · reproduced.** A working “All” link serves as a reset, but readers also need a return to the list they were browsing.

| Entry and action | Observed result | Proposed return |
|---|---|---|
| [Cuts, page 2](http://127.0.0.1:3000/finance-research-plus/articles?topic=Cuts&page=2) → FOMC article → All financial articles | One result became five. Both topic and page disappeared. | Back to results, with Cuts and page 2 restored and the FOMC link focused |
| [News, page 2](http://127.0.0.1:3000/news?page=2) → first of nine headlines → All headlines | Returned to /news with no page parameter | Back to headlines on page 2, focused on the story ID |
| [Blog, page 2](http://127.0.0.1:3000/blog?page=2) → first post → Research blog | Correct page. Focus was on the document body. | Focus the originating headline after rendering |
| Member posts → detail → Member posts | Code builds a link to the list root. No published test record available. | Keep the page and post ID, then test a removed post |
| [BTC search](http://127.0.0.1:3000/market/collection?q=BTC&sort=name) → Source → Market feed | Query, sort and #BTCUSD restored. The article received focus. | Preserve this behavior |

Keep “All” as an explicit reset when useful. Use validated list parameters for page, topic, institution and search. Retain a stable item ID and focus once after loading. If the item disappeared, preserve the filters, focus the results heading and announce what changed. Direct and shared URLs need a predictable parent link even without browsing history. Keep account identifiers, drafts and arbitrary redirect URLs out of return parameters. Do not steal focus during a background refresh.

Start in `frontend/app/finance-research-plus/articles`, `news-feed.tsx`, `news/[id]`, `blog` and `blog/community`. Compare with `market/collection/feed.tsx`. See [GOV.UK back links](https://design-system.service.gov.uk/components/back-link/) and [WCAG focus order](https://www.w3.org/WAI/WCAG22/Understanding/focus-order.html).

### NAV-04. Identify the page in browser tabs and navigation

**Medium · reproduced.** The financial article inherited “Trade Analysis — Research Workspace”, the same title as Overview. The news detail used “News summary — Trade Analysis”. The community detail has a fixed title in code. Use the actual headline plus a short section name. Give missing and unavailable stories distinct titles. Update client-loaded titles when the matching story resolves.

Opening News Media on both a blog post and the member directory marked /blog as the current page. The dashboard sample similarly marked /dashboard. Pass the actual route to the header, use a section cue for ancestors and reserve page for exact matches within each navigation group. A selected filter in a different group can still have its own current item. Verify with two articles open, browser history and a screen reader's links list. See [WCAG page titles](https://www.w3.org/WAI/WCAG22/Understanding/page-titled.html) and [link purpose](https://www.w3.org/WAI/WCAG22/Understanding/link-purpose-in-context.html).

### NAV-05. Reduce repeated keyboard stops

**Medium · reproduced.** The first article on blog page 2 had three links to /blog/reading-a-spread. The image, headline and Read article repeated the same destination. Combine them into one named link. Keep Like, Save and Share as separate buttons outside it. With three cards this removes six duplicate stops. Preserve a visible focus indicator around the clickable region. Apply [W3C technique H2](https://www.w3.org/WAI/WCAG22/Techniques/html/H2). This is an efficiency improvement, not a claim that every duplicate link fails WCAG.

### NAV-06. Review touch targets and bypass paths

**Medium · needs manual spacing checks.** The size screen found 37 repeated instances with at least one dimension under 24 CSS pixels. Overview source links measured 16 px high. Several Terms links and the login demo link measured 21 px. Check adjacent targets and inline exceptions before filing failures. Aim for 44 px for standalone controls where practical. Keep inline citations readable. See [WCAG target size and spacing](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html).

On desktop, Skip to content followed by Tab landed on Overview from Research, Member posts from Blog, Filter plans from the demo, Macroeconomics from Financial Articles and Research from Market Collection. The skip link reaches main, but secondary navigation can still precede the task. Add a focused “Skip to results” or “Skip to review” where repeated controls make the path long. Keep the existing page-level skip link.

At 360 px, starting immediately after activating Skip to content, the measured Tab counts were one to Try review demo on Overview, one to the first login input, five to the first blog heading on page 2, eight to pair search, nine to the filtered publication heading and sixteen to the pending review reason. These are local baselines for the same controls and data, not WCAG limits.

## Revamp sequence and release checks

1. **Navigation and unsent work.** Add failing browser tests for the two Back variants and the pending draft. Fix those first. Keep the working History jump, which focused #plan-history, and AI Research menu behavior, where Enter opened the disclosure, Tab reached Research overview and Escape returned focus to the closed trigger. Compare the [WAI disclosure navigation example](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/examples/disclosure-navigation/).
2. **Reading and search.** Implement contextual return links, distinct titles, correct current-page markers and one blog destination per card. Test search, pagination, empty lists, removed stories and direct detail URLs. Use a short [status message](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html) for results and retries without moving focus on every keystroke. Retain the news publisher link's existing new-tab announcement.
3. **Access and high-consequence actions.** Seed disposable accounts with zero, one and multiple memberships, one pending plan and one published member post. Check eligibility changes, signed-out deep links, retry after failure and account switches. Confirm the user can tell a local marker from a submitted team decision, and a simulated run from a provider request. Use mocks for billable actions.
4. **Human validation.** Repeat the inventory with keyboard only, NVDA with Firefox, VoiceOver with Safari, 320 CSS px, 200% text enlargement and 400% zoom. Check visible focus under sticky bars, touch spacing, status announcements and chart alternatives. Ask a guest to find supporting evidence, a reader to compare two publications and an invited reviewer to resume an unfinished task. Record wrong turns, lost inputs, task completion and requests for help. Do not record typed notes or credentials.

The acceptance target is zero lost notes in the specified demo transitions, no mismatch between URL and rendered content, one primary destination per blog card and a predictable return to each selected result. Recheck the [page inventory](micro-navigation-inventory.md) after each batch.

## Traceability

The six NAV identifiers correspond to the acceptance checks in [issue #124](https://github.com/vitrixLab/trade/issues/124). The [captured counts](micro-navigation-counts.csv) exclude workspace IDs, account data and event payloads. The counts describe the automated sample only. The interaction findings above are tester observations, separate from the counts. Proposed remedies are planned work. No human approval or accessibility certification is recorded.

Prepared by OpenAI Codex (GPT-6, Codex CLI 0.172.0) under [AAP v1.2.2](../AAP_V1.2.2.md). The frontend maintainers own follow-up review.
