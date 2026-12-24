# Loading inventory for QA v2

Baseline reviewed 24 December 2026 at commit 4473472. The route table describes that baseline. The follow-up below records the implementation and retest.

## Implementation and retest

Removed the eleven route loading files and the overview fallback. The shared page mockups no longer replace site navigation, forms, notices or sample content. Loading feedback belongs to the pending component. Session checks, protected redirects and server-side checks that can return 404 still finish before rendering. In particular, the private review queue and individual community article keep their blocking existence checks. The public community list can stream independently.

The collection and its four loading cards share a page size. News reserves one story on an unbounded feed and the requested slots on overview and dashboard. Market data, charts, login methods, account identity, publishing membership and journal requests have local feedback. Previous quotes remain visible on failed refresh with an update warning. Empty and error results replace the pending UI.

| Retest, pending → populated | 390px wide | 1440px wide |
|---|---:|---:|
| Market updates section | 1634 → 1696 | 1686 → 1755 |
| First collection card | 346 → 343 | 358 → 357 |
| News feed with one story | 502 → 503 | 675 → 676 |
| News summary | 534 → 555 | 707 → 699 |

Actual content still determines final height. Pagination, long titles, wrapped values and variable story counts can add space. These examples do not measure every route. See frontend/e2e/data-loading.spec.ts for delayed-response checks.

**Keep the page in place.** Render known titles, labels, filters, links, local content and reserved media frames immediately when authorized. Put a placeholder only where a pending response will supply a value, row, image or document. Keep populated content during refresh and show a small updating status. Never expose private content before authorization.

## Baseline evidence from Chrome

Local production build at 127.0.0.1:3000, 900 CSS pixels high. Each cell is the pending height → populated height in CSS pixels. These are element heights, not CLS scores or design targets.

| Region | 390px wide | 1440px wide |
|---|---:|---:|
| Market updates section | 1057 → 1669 | 1061 → 1729 |
| First collection placeholder → first card | 275 → 343 | 275 → 357 |
| News feed including its header, one story | 182 → 503 | 198 → 676 |
| News summary stream, one story | 24 → 555 | 24 → 699 |

To reproduce, open a fresh Chrome page per width. Hold the browser request for /api/market/collection or /api/news until fonts are ready and wait 250 ms. Read getBoundingClientRect().height for the Market updates section, first .feed-placeholder or .feed-stream. Release the request, wait for the saved price or headline, then measure again after 300 ms. Use the first article for the populated market card. The collection used the local 16-pair saved snapshot with four entries per page. The news fixture used one BBC Business story titled “Gold markets” without a publisher photo. The news detail ID was 1234567890abcdef12345678. Headline length, viewport, fonts, activity and image availability can change these dimensions.

Only these three routes were measured with delayed data. Other findings come from source inspection. The inventory covers 28 page files and 29 route patterns. The dynamic section serves research and approvals. Dashboard has its own explicit route. Eleven pages have loading.tsx and the overview uses an inline page fallback. A missing route fallback is often correct.

## Route inventory

Paths are relative to frontend/app. “Route” means a loading.tsx boundary. “Gate” means access or availability must be resolved before revealing the protected UI. Every page also inherits the shared header.

| Route | Current behavior | What should wait |
|---|---|---|
| / | Whole overview fallback, then spot skeletons and news status | Keep public overview and headings visible. Resolve member actions separately. Reserve spot values, collection rows and three headline slots independently. |
| /research | Access check, generic collection lines and action status | Keep the research shell and journal controls. Match four quote tiles. Show a run placeholder only after requesting history or generation. |
| /approvals | Gate and simulated order | No order skeleton after authorization. Resolve only the local review marker. |
| /dashboard | Gate, local sample and two remote stories | Render sample metrics and checklist once authorized. Isolate review state and two story slots. |
| /dashboard/sample | Route fallback over a bundled snapshot | Remove sample placeholders. Preserve the gate and render the full local document. |
| /market/collection | Route and three client placeholders, four records per page | Use one card template for loading and loaded states. Keep toolbar, filters and bookmarks visible. Reserve the byline, price, P&L, activity, timestamps and action row. Load activity independently. |
| /market/source | Local directory and pair icons | No skeleton. Reserve existing icon boxes and keep text and links visible. |
| /market/source/[symbol] | Route plus separate saved and latest-trade boundaries | Keep pair identity, chart link and headings. Reserve provider, price, P&L, exact value, time rows and status. Reserve trade price, quantity, time and ID only for crypto. Preserve invalid-symbol 404s. |
| /evidence | Pair picker and chart status | Keep picker, controls and navigation. Reserve the final plot or external frame dimensions while data loads. |
| /evidence/[symbol] | Route plus quote and chart status | Keep known pair, chart controls and source links. Separate quote, history and requested comparison. Preserve symbol validation and selected interval. |
| /news | Status line before cards | Keep heading, links and explanatory copy. Reserve first-page story geometry using the actual media ratio, metadata, title and actions. |
| /news/[id] | One line before full story | Keep back link and related rail. Reserve the article shell, source/date, title, media, summary and actions. End on missing story or error. |
| /blog | Bundled posts and pagination | No skeleton. Reserve image dimensions. |
| /blog/[slug] | Local post lookup | No skeleton. Keep article text readable during image decode and preserve missing-slug handling. |
| /blog/community | Server waits for member list before returning shell | Stream only post rows and pagination. Keep navigation visible and distinguish empty from unavailable. |
| /blog/community/[id] | Server waits for post lookup | Reserve only remote title and body after validation. Keep missing-post response semantics. |
| /blog/write | Client entitlement and submission history check | Keep public context. Wait for authorization before showing editor. Separate history loading and submission progress. Retain drafts. |
| /finance-research-plus | Gate and bundled macro observations | No table shimmer. Date, comparisons, filters and export operate locally. |
| /finance-research-plus/articles | Gate and local publication catalog | No skeleton for filters, article rows or pagination. |
| /finance-research-plus/articles/[id] | Gate and local publication | No skeleton. Preserve unavailable and invalid article handling. |
| /finance-research-plus/global-markets | Gated page, asynchronous index and price requests | Reserve each fetched number and timestamp independently. Keep GDP, exchange directory and local calculator visible. Retain previous figures during refresh with their timestamps. |
| /login | Route shows email/password before session and methods resolve | Remove the speculative form. Keep heading, wait for enabled methods and reserve Google widget only when configured. CBT must remain usable if Google fails. |
| /account | Gate and client session check | Keep authorized navigation. Reserve profile and memberships only. Show onboarding only after checking the account. |
| /workspace | Route over local plan queue and browser state | Render demo plans and filters immediately. Wait only for saved personal decisions. |
| /workspaces/[workspace_id]/reviews | Route while server verifies queue across two reads | Preserve membership, redirects and consistency checks. After authorization reserve only queue rows. Never show demo identities or stale results from another workspace. |
| /api-tester | Route shows a request-body placeholder before any test | Render presets, input and actions immediately. Show pending status in response area only after Run. Do not echo credentials. |
| /terms | Route over local legal copy | Remove route skeleton. Render text, credits and navigation directly. |
| /privacy | Route over local policy | Remove route skeleton. Render policy and navigation directly. |
| /accessibility | Route over local statement | Remove route skeleton. Render statement and navigation directly. |

## Implementation order and acceptance checks

1. **Eliminate misleading states.** Review page-skeletons.tsx and its callers before deleting unused branches. Replace the generic login and API tester forms first. Remove static route fallbacks and avoid reintroducing them through a parent loading file. SiteHeader must show only public links while access is unknown. Keep the related rail and footer stable.
2. **Fix measured gaps.** In market/collection/feed.tsx and placeholders.tsx share page size, card grid, avatar dimensions, spacing and actions. The existing e2e/collection-feed.spec.ts assumes three placeholders. Update it in the same change. In news-feed.tsx and news/[id]/story.tsx reuse article layout and existing news-image.tsx aspect ratios. For an unknown result count reserve only a reasonable visible set, then reconcile to the actual count. Keep the media menu trigger stable and load only its open headline list.
3. **Isolate other requests.** Prioritize market/source/[symbol]/page.tsx, market-collection.tsx, evidence charts and global-markets/stocks.tsx. Reuse the value-only pattern in spot-prices.tsx. Follow with account, community and authorized review data. Avoid duplicate route and component skeletons for one wait.
4. **Verify before rollout.** At 320, 390, 768 and 1440px compare pending and populated boxes with the same viewport, fonts and fixture. Check direct loads and client navigation. Assert known controls stay visible and focused, no horizontal overflow, and matching fixed-size avatar, media, chart and action boxes. Test partial data, slow requests, retries, failure, empty results, signed-out redirects and disabled pilots. Never use zero to stand in for missing financial data.
5. **Accessibility.** Retain ui-skeleton.tsx decorative aria-hidden spans and globals.css finite animation and reduced-motion behavior. Mark only the changing region busy and give each request a single concise status. Clear busy state on success, empty, failure or cancellation. Test keyboard order, reduced motion and forced colors. Recheck session changes and avoid leaking previous account data.
