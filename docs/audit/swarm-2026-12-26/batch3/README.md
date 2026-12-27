# Batch 3 · Navigation, accessibility and publishing

**[QA v2 6308ab2](https://github.com/vitrixLab/trade/commit/6308ab21a3982bd859aa91b75ea820c349a5f285) · 26 December 2026 UTC · Windows · Chromium**

Read [A07 on navigation](a07/README.md), [A08 on charts](a08/README.md) and [A09 on publishing](a09/README.md) alongside the [test-by-test register](browser.csv). Their local reports describe evidence available at the time of their handoffs. The coordinator subsequently completed the browser checks below.

## Browser coverage

The production webpack build ran on Node 22.23.4 with Playwright 1.65.2. A disposable export contained the pinned frontend, backend and examples. The test launcher and fixture used API port 18636 instead of 18000 to avoid an occupied port. The product files were unchanged. The API used temporary SQLite and synthetic identity and quote fixtures. All times below are UTC.

| Start | Configuration | Repository tests | Additional observations |
|---|---|---|---|
| 06:10:50 | Default on port 13000 | 135 passed, 15 conditionally skipped, 0 failed | The first export lacked the examples directory. Restoring it from the same commit and rerunning the entire suite cleared all four file errors. |
| 06:04:44 | Finance Research+ on 13001 | 30 passed including the separate QA navigation test | Two browser observations reproduced the chart and reaction issues below. |
| 06:10:12 | Seeded workspace on 3129 | 3 passed including the separate author and reviewer bid replay | One browser observation reproduced the AI history loss below. |

Join on relative file, declaration line and test title. The 14 finance skips and one two-account skip all ran successfully in their enabled configuration. **151 distinct repository tests passed across configurations** including 150 default declarations and one additional QA test. Seventeen passing declarations ran twice. The three coordinator observations deliberately exercised defects and are excluded from the passing-test count.

## Reproduce the observations

1. **A08 · Chart legend.** Enable the finance pilot. At 320 × 780 open the [Global Markets page](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/frontend/app/finance-research-plus/global-markets/page.tsx) with `?view=exchanges&all=1`. Select Bubbles. Compare computed fills on `figure circle` and backgrounds on `figure tbody i` before and after emulating forced colors. The 25 circles retained eight fill colors. The 27 swatches changed from eight colors to white. The document remained 320 px wide. Give each point a visible identifier shared with the table. Recheck keyboard, touch, real high contrast and assistive technology.
2. **A09 · Shared reading state.** In two tabs in the same fresh browser context, load the same mocked story at `/news` before either tab interacts. Save in tab A and verify pressed. Like in tab B and verify pressed. Reload A. Like remained pressed while Save became false. [The actions component](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/frontend/app/news-feed.tsx#L16-L55) writes each tab's prior array. Reconcile the latest marks before a write and synchronize tabs. Preserve offline behavior. This observation is distinct from the [#88 hydration thread](https://github.com/vitrixLab/trade/pull/88#discussion_r4957830867).
3. **A11 · Out-of-order reports.** Start a temporary account authorized for the pilot. Intercept every request to `/api/pair-analysis`. Separate free GETs from POSTs. In a fresh tab choose Run or reuse for BTC, accept and hold its response. Switch to ETH and back to BTC, then confirm a second Run or reuse. Exactly two confirmations produced two BTC POSTs. Return valid memo 2 before memo 1. The screen showed memo 2 while session storage contained only memo 1. Closing and reusing opened memo 1 without a third request. Simulated provider and quote failures preserved memo 1. [A11’s separate handler probe](../batch4/a11/README.md) reproduced the loss with another pair. No paid request was made.

## Replay conditions

Use a clean copy of the pinned checkout with dependencies installed. Build the frontend with `npm run build -- --webpack` and run `npm run test:integration` with the same local backend origin at build and runtime. To reproduce the pilot subset set `FINANCE_RESEARCH_PILOT=1` for both test runner and server. Select chart-loading, finance-research, global-charts, micro-navigation, outbound-links and the QA navigation spec on the same Next server. Supply an empty test data directory and local origins. Never reuse a deployed account.

For the seeded run follow the [two-account setup](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/docs/frontend/evidence-paper-trading-qa.md) with the same temporary API port as the build. Seed the workspace test fixture and generate separate short-lived sessions for the owner and reviewer. Use the same ephemeral values in the Playwright worker and API. The server must receive the frontend origin on port 3129. The approval used the API and the browser recorded the synthetic bid. Real identity, customer onboarding, billing, editorial review and release acceptance remain unverified.
