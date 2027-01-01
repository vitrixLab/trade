# Trade navigation and link inventory

This review covers 32 page destinations, including dynamic routes. The [link occurrence list](link-occurrences.csv) records 165 explicit JSX links and form actions in the app, with source paths, line numbers, labels and destination expressions. A dynamic link can generate many URLs. The table evaluates names by destination, including those populated from data. External sources were reviewed by name and purpose only.

## Changes in the local build

- **Pair charts** now opens `/charts`. The old `/evidence` path and its children redirect permanently. Selected pairs, filters and sample source paths are preserved. The workspace API still uses its existing evidence endpoint.
- **Market feed** identifies the collection page. **Market data (JSON)** identifies the raw data. **Show chart** loads the selected pair. **Back to chart** returns from the data table. **Explore pair charts** replaces a claim that two pairs could be compared.
- **Finance Research+**, **Portfolio**, **Transaction plans** and **Pending reviews** are available to the local sample member. Pending reviews opens a single workspace's pending queue. For several workspaces, choose the appropriate workspace on Account. The public Review demo is separate.
- **Bid** proposes buying at or below a limit. **Ask** proposes selling at or above a limit. Both use an example price and require independent approval before replay. **Buy** uses the example price directly. **Bot** creates an inactive draft. None places a live order.
- **Back to portfolio** replaces ?Back to dashboard?. **Review demo** replaces ?Plan reviews? in the API tester. Titles now distinguish pair charts from paper scenarios.

Other recommendations below are suggestions for future copy edits. The route column uses the current canonical URL.

## Page destinations

There are 31 Next.js `page.tsx` files. The dynamic `[section]` supplies `/research` and `/approvals` alongside 30 other page patterns, for 32 in total. Brackets denote variable segments.

| # | Route | Earlier or existing wording | Recommended label | Assessment |
|---|---|---|---|---|
| 1 | `/` | Overview, Trade Analysis home | Overview | Keep. The wordmark can retain its accessible home label. |
| 2 | `/login` | Sign in, Sign in to review | Sign in | Keep. For a gated ticket, use “Sign in for paper trading” and preserve the selected pair. |
| 3 | `/account` | Account, Open account | Account | “Open account” sounds like registration. Use “View account” for an existing user. |
| 4 | `/workspace` | Review demo, Public review demo, Plan reviews | Review demo | Standardize. The public queue holds practice data. |
| 5 | `/workspaces/[workspace_id]/reviews` | Team reviews, Review plans, Workspace reviews | Pending reviews | For the pending view only. Use “Review queue” as the parent name and “Decided plans” for completed decisions. |
| 6 | `/research` | AI Research, Research overview, AI research | AI research | Use this for the menu and “Research overview” for its landing link. Distinguish public simulation from private generation. |
| 7 | `/market/collection` | Market Collection, Market feed, Collection data | Market feed | Unified links to the filterable list. The JSON endpoint has a distinct label. |
| 8 | `/market/source` | All sources, Market sources | Market data sources | Clarify that this is the directory of market data providers. |
| 9 | `/market/source/[symbol]` | Source, Read saved price and source | BTC/USD price source | Include the pair in the accessible name. Preserve return filters. |
| 10 | `/charts` | Pair Charts, Pair charts | Pair charts | Accurate page title. Change “Show” to “Show chart”. Keep the selected symbol in the URL. |
| 11 | `/charts/[symbol]` | Pair details, Chart, Gold evidence | BTC/USD chart and details or USGOLD paper scenario | Label by destination type. A market chart and a fixed scenario have different data. |
| 12 | `/charts/[symbol]/source` | View full sample record | View sample data | Only the three demo instruments have a source here. A real pair uses /market/source. |
| 13 | `/api-tester` | API Tester, API tester | API tester | Keep the acronym. In its sidebar, relabel “Plan reviews” as “Review demo”. |
| 14 | `/approvals` | Transaction plans, Review cost estimate | Transaction plans | Retain the familiar navigation label. Use “Review sample order costs” on the example card. |
| 15 | `/approvals/estimate` | How the estimate works | How order costs are estimated | Identifies the estimate without surrounding context. |
| 16 | `/dashboard` | Portfolio, Back to dashboard | Portfolio | Standardize the return link as “Back to portfolio”. Disclose sample balances on the page. |
| 17 | `/dashboard/sample` | Sample portfolio snapshot | Sample portfolio snapshot | Keep. This is the explanation of the sample. |
| 18 | `/dashboard/sample/source` | View portfolio source record | View sample portfolio data | Signal that this is a sample record. |
| 19 | `/finance-research-plus` | Finance Research+, Macroeconomics | Finance Research+ | Keep the product name globally and “Macroeconomics” for the section tab. |
| 20 | `/finance-research-plus/articles` | Financial Articles | Financial articles | Use sentence case for the library tab. |
| 21 | `/finance-research-plus/articles/[id]` | Article title | Article title | Keep the title. Retain search filters on “Back to results”. |
| 22 | `/finance-research-plus/global-markets` | Global Markets | Global markets | Use sentence case consistently. Preserve GDP, Stock exchanges and USD index tabs. |
| 23 | `/news` | News, Finance news, All headlines | Finance news | Make the topic explicit. The parent menu “News Media” also holds blog content, so use “News and blog”. |
| 24 | `/news/[id]` | Story headline | Story headline | Keep. Separate the internal summary from the outbound publisher link. |
| 25 | `/blog` | Blog, Research blog | Research blog | Standardize. |
| 26 | `/blog/[slug]` | Article title | Article title | Keep. The action “Compare two pairs” opens a single-pair selector. Rename it “Explore pair charts”. |
| 27 | `/blog/community` | Member posts, Read member posts | Member posts | Keep. “Read member posts” works as a call to action. |
| 28 | `/blog/community/[id]` | Member post title | Member post title | Keep. Retain the originating page on return. |
| 29 | `/blog/write` | Write a post | Write a post | Keep. Explain publishing eligibility on arrival. |
| 30 | `/terms` | Terms of use | Terms of use | Keep. The ticket links to two sections below. |
| 31 | `/privacy` | Privacy policy | Privacy policy | Keep. |
| 32 | `/accessibility` | Accessibility | Accessibility | Keep. Update keyboard instructions if the chart button is renamed. |

## Query strings, fragments and generated links

| Target | What the link should communicate |
|---|---|
| `/charts?pair=BTCUSD` | Select a pair from the 16 entries in `lib/chart-data.ts`. Default BTC/USD. Preserve the pair across sign-in. |
| `/charts/[symbol]`, `/market/source/[symbol]` | Use lower-case path segments for xauusd, eurusd, btcusd, ethusd, solusd, xrpusd, dogeusd, adausd, bnbusd, bchusd, ltcusd, linkusd, avaxusd, dotusd, xlmusd and hbarusd. Show a readable pair, e.g. BTC/USD. |
| `/charts/usgold`, `/charts/mnq`, `/charts/mgc` and their `/source` children | Fixed practice examples. Keep USGOLD separate from XAU/USD spot. Do not generate `/charts/btcusd/source`. |
| `/market/collection?q=…&view=…&sort=…#BTCUSD` | Return to the selected market card. Preserve filters. An anchor cannot focus a row filtered out of the current result. |
| `/workspace?status=all&plan=…#plan-detail` | “Review sample plan”. Public filters also include draft, pending and decided. |
| `/workspaces/[workspace_id]/reviews?status=pending` and `?status=decided` | “Pending reviews” and “Decided plans”. Where several workspaces exist use “Choose workspace” with `/account#workspaces`. |
| `/research#journal-title`, `/#spot-heading`, `#main` | “Paper trade journal”, “Market prices” and “Skip to content”. |
| `/terms#paper-trading`, `/terms#market-data` | “Paper trading rules” and “Market data sources and credits”. Both IDs exist. |
| Finance article `q`, `institution`, `topic`, `page` and global market `view=exchanges` or `view=dxy` | Preserve selected filters and tab. Use “Clear filters”, “Back to results” and “Skip to results”. |
| Blog, community and news `page` links, `#reading-results` | “Previous page”, “Next page”, “Back to headlines” or “Back to member posts”, as appropriate. |
| `/login?next=…` and `/account?next=…` | Keep the return-path allowlist in `lib/access.ts` synchronized with any future route aliases. |
| `/api/market/collection` | Raw data endpoint referenced in review records. If displayed directly, use “View market data JSON”, distinct from the HTML feed. |

## External destinations and downloads

- Use provider names on price references, including Binance.US, Gold API, Metals.Dev, iShares, EODHD and FRED. Identify delayed or benchmark prices in nearby text.
- Keep publisher names on outgoing news stories and institution names on original financial publications. Use “Read original article at [publisher]” for a second link to the external story.
- Global market panels link to World Bank indicators, stock exchange sites, ICE index methodology, futures documentation and FRED series. Prefer a descriptive dataset or exchange name over “Source data”. Mark PDF links.
- Keep third-party credit and license links for TradingView, Creative Commons, Fontsource, CryptoLogos, Lucide, Unsplash and institution policies. Identify the source and preserve visible focus.
- Review evidence links can come from individual records. Show the source and article title when available. Keep external links distinct from local practice evidence.
- Downloads are actions. Name the file type and contents, e.g. “Download sample rates CSV” or “Download market data JSON”. Do not call the download “Source”.

## Checks and limits

I traced page files, literal links, dynamic generators, sample fixtures and relevant anchors. I found no confirmed missing literal internal page in this source snapshot. Authentication redirects, disabled Finance Research+ configuration, unknown symbols and unavailable records may prevent navigation. The retired workspace invitation APIs are intentionally absent. External availability, provider responses, browser focus behavior and running session entitlements were outside this static review.

Key sources include `lib/access.ts`, `app/media-menu.tsx`, `app/site-header.tsx`, `app/account/account-panel.tsx`, `app/charts/{page,pair-picker,paper-panel,ticket}.tsx`, `app/charts/[symbol]/page.tsx`, `lib/{chart-data,spot-prices,demo-plans,collection,review-records,posts}.ts` and `app/workspace/plan-queue.tsx`.
