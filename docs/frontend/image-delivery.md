# Finance reading images

[Issue 101](https://github.com/vitrixLab/trade/issues/101) · [PR 103](https://github.com/vitrixLab/trade/pull/103) · [Architecture audit 53](https://github.com/vitrixLab/trade/issues/53#issuecomment-7807909724) · [QA preview](https://deploy-preview-103--trade-analysis-dev.netlify.app/blog)

## Rights and delivery

[News delivery](../../frontend/lib/news-photo.ts) selects one validated original from the RSS item when building the headline snapshot. Both sizes use the same source URL. For an item without media, a limited set of article hosts can supply Open Graph metadata. The browser resolves that reference once when the card approaches the viewport, then uses the resulting photo reference for both requests.

The [news photo route](../../frontend/app/api/news-photo/%5Bsource%5D/%5Bid%5D/%5Bfile%5D/route.ts) takes a source index, [authenticated encrypted reference](../../frontend/lib/photo-snapshot.ts) and fixed variant. References expire after one hour, covering the 15-minute shared feed cache. No second RSS fetch is required. The route verifies the reference and image host, rejects redirects, limits bytes and pixel counts and re-encodes the result. Publisher bytes may change at the same URL. The service retains no archive.

The [Next configuration](../../frontend/next.config.js) creates a server-only random key in the frontend working directory when building or starting development. Keep the ignored key private and deploy the same build artifact for both routes. Rebuilding from a clean checkout rotates the key. Purge stale feed caches when rotating and refresh older open tabs to obtain new references. Local tests require a build first.

News derivatives use a 15-minute private browser cache. Only missing or blocked previews use the locally hosted [Unsplash newspaper photograph](../../frontend/media/source-trail.jpg). The feed and summary label it as an illustration and load its 160px preview before upgrading. A failed publisher upgrade keeps the genuine thumbnail. The menu uses a thumbnail only. If both preview sources fail, the bundled SVG keeps the frame in place.

The preview is for QA. Publisher rights, permitted transformations, image credits and retention still need confirmation before general release. Preserve publisher attribution and the link to the original article. For withdrawal disable the relevant source in the image allowlist and account for existing private browser caches.

The six blog [editorial source URLs and descriptions at QA baseline](https://github.com/vitrixLab/trade/blob/f6327a062edb3c146fa6b870f3cf0ec0391868f1/frontend/lib/posts.ts#L1-L55) correspond by slug to the [published SHA-256 inventory for 101](https://github.com/vitrixLab/trade/blob/a75fd7aa2bf57e4a4424faeb0ed2c1a1607afd12/frontend/lib/photo-versions.json#L1-L8). The [Unsplash License](https://unsplash.com/license) permits downloading, modifying and distributing standard photos including commercial use. Keep the voluntary Unsplash credit and descriptive alt text. This inventory assumes standard photos and does not establish separate releases for depicted brands or people.

The separate [blog image route](https://github.com/vitrixLab/trade/blob/a75fd7aa2bf57e4a4424faeb0ed2c1a1607afd12/frontend/app/api/images/%5Basset%5D/%5Bversion%5D/%5Bfile%5D/route.ts#L1-L34) accepts only canonical public variants. No external fetch, redirect resolution, cookie forwarding or member uploads. Four distinct jobs per process can run concurrently. Equal jobs share work. Failures are private and uncached. Local reads have a two-second timeout and 2 MiB cap. Sharp limits JPEG input to four megapixels and encoding to three seconds. Menu images mount on intent. Blog cards load lazily and the blog article loads eagerly. News cards and summaries use a 160 by 90 JPEG first. Only the lead news feed photo and standalone summary preload the preview as soon as the feed resolves. Embedded feeds stay lazy. After the window load event and preview response, visible news photos upgrade to a display-sized WebP. A failed upgrade leaves the preview visible. Where a publisher supplies just one size the server may need to download the original to make the small preview. The browser receives the small derivative first. The menu uses only its thumbnail preset.

Browsers cache for one day and shared caches for seven days. Replace the JPEG and digest together. Bump v1 for any change to center crop, preset dimensions or encoding. For withdrawal remove the file and manifest entry, redeploy and purge Netlify site caches including any CDN variants. Existing browser copies may persist until expiry. For rollback redeploy the [QA baseline](https://github.com/vitrixLab/trade/commit/f6327a062edb3c146fa6b870f3cf0ec0391868f1) and purge. That restores direct external loads, so use local placeholders instead during rights incidents.

## Measurements

One local production Chromium sample per route and width, DPR 1, height 850, fresh context then same-context revisit. CDP encoded image bytes include headers and any related news fallback loaded during the sample. LCP in ms and CLS observed through 1.1 seconds after the first article image loaded. Each pair shows QA baseline then [101 implementation](https://github.com/vitrixLab/trade/commit/a75fd7aa2bf57e4a4424faeb0ed2c1a1607afd12), before the hydration fix.

| Page and width | Cold bytes | Cold LCP | Cold CLS both | Warm bytes | Warm LCP |
|---|---:|---:|---:|---:|---:|
| Blog 320 | 215369 → 42984 | 700 → 1016 | .000162 | 0 → 0 | 388 → 328 |
| Gold 320 | 142766 → 25640 | 308 → 184 | .000162 | 0 → 1198 | 348 → 336 |
| Blog 768 | 215369 → 42984 | 408 → 248 | .000479 | 0 → 0 | 352 → 344 |
| Gold 768 | 142766 → 26838 | 492 → 236 | .000479 | 1198 → 242 | 372 → 336 |
| Blog 1280 | 215369 → 61268 | 684 → 452 | .000211 | 0 → 0 | 372 → 340 |
| Gold 1280 | 143964 → 38122 | 1236 → 208 | .000211 | 242 → 242 | 340 → 404 |

Warm CLS was zero throughout. The mobile blog cold LCP and desktop article warm LCP increased. Repeat with field data before drawing latency conclusions.

On [Netlify deploy 6b23ead1](https://app.netlify.com/projects/trade-analysis-dev/deploys/6b23ead1e616911599f6e21c), reading-gold at 640×360 WebP quality 74 returned 36,568 bytes via Sharp (1.094 s then 0.975 s, durable hit) and 35,058 via [Netlify Image CDN](https://docs.netlify.com/build/image-cdn/overview/) (1.101 s then 1.010 s, edge misses). CDN used the public 1200×675 article JPEG as input, introducing another lossy encode. Sharp uses the verified source directly and keeps the variant allowlist in one place. Timings include network setup.

Local production build passed. Playwright reported 61 passed (1.3m) with the API fixture on port 18492. The suite includes failed images before hydration, keyboard and touch intent, hostile paths, format and dimension checks and same-origin requests at all three widths.

### Headline image follow-up

The earlier timings and test count predate [progressive news images](../../frontend/app/news-image.tsx). Local production build, lint and all 64 integration tests passed. [Browser checks](../../frontend/e2e/news-images.spec.ts) held the window load event open on the feed and standalone summary, checked a single preview request before release and verified the preview survives an upgrade failure. A 390px Chromium check observed a 160px JPEG followed by a 480px WebP. Those measurements used the previous illustrative images and do not establish publisher availability. The [publisher tests](../../frontend/e2e/news-images.spec.ts) check article identity, host validation, request order and failed upgrades.

### Review remediation

The [local review](https://github.com/vitrixLab/trade/pull/103#pullrequestreview-6394413857) identified separate feed snapshots, unrelated preview and upgrade images, and a collapsed frame after two failures. The [regression checks](../../frontend/e2e/news-images.spec.ts) exercise feed replacement, same-width alternatives, modified references and stable headline coordinates.

_AI-Tool: OpenAI Codex · AI-Model: GPT-6 · Role: implementation and verification · Generated: 2026-12-17 · Scope: finance reading images_
