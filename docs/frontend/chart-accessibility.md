# Pair charts and accessible research workflows

[Open the chart hub](https://trade-analysis-dev.thekeithhopkins.com/evidence) · [Market feed](https://trade-analysis-dev.thekeithhopkins.com/market/collection) · [Frontend review](https://github.com/vitrixLab/trade/pull/88)

## Placement and purpose

| Surface | What belongs here | Review criterion |
| --- | --- | --- |
| [Pair charts](../../frontend/app/evidence/page.tsx) | One active chart, explicit pair selection, optional reading guide and link to pair details. BTC/USD is the default. | Changing a selection only loads the pair after Show. A shared URL restores the pair. |
| [Instrument details](../../frontend/app/evidence/%5Bsymbol%5D/page.tsx) | Interactive chart alongside the independently sourced quote, when available. | Preserve symbol and distinguish the market chart from a synthetic sample. |
| [Collection feed](../../frontend/app/market/collection/feed.tsx) | Saved value, observation time, source and a chart link per supported instrument. | A reader can scan the feed without navigating multiple canvases or starting a price request per post. |
| [Source record](../../frontend/app/market/source/%5Bsymbol%5D/page.tsx) | Readable provider, date, unit and value with a chart link. | A delayed observation or a reference rate stays distinguishable from a recent trade. |
| [Plan review](../../frontend/app/workspace/plan-queue.tsx) | Keep dated evidence next to its decision. Link out for market context. | Never replace a reviewed observation with the current market or imply a single quote is a candle. |
| [Portfolio](../../frontend/app/dashboard/dashboard-view.tsx) | Keep known holdings and missing valuations explicit. | Defer performance charts until a dated, currency-consistent valuation series exists. |
| [Overview](../../frontend/app/page.tsx), account, login and API tester | Preserve the existing landing page and task-focused controls. | No background chart downloads for unrelated tasks. |

## Reading paths

**Learning the chart.** Choose a pair, press Show, and open How to read a chart. On crypto, select Line to follow closing prices. Switch to Candlesticks and compare open and close to identify direction without relying on red or green. Read the high and low for the range. A bar can change until its interval ends.

**Keyboard and screen reader use.** On the [native crypto chart](../../frontend/app/evidence/%5Bsymbol%5D/price-chart.tsx), focus the plot and use Left or Right for one bar, Home for the oldest loaded bar and End for the latest. Keyboard selection announces time, prices and volume. Data table replaces the canvas with a scrollable table. Press Pause updates to keep the current snapshot steady. Resume updates requests fresh bars. Changing the interval or pair loads a new series and restarts updates.

**Quantitative inspection.** Compare identical symbols, sources, intervals and UTC boundaries. The [history endpoint](../../frontend/app/api/market/candles/route.ts) requests up to 240 Binance.US bars at 5m, 15m, 1h, 4h or 1d. The table lists the most recent bar first. Volume is in base asset units. Inspect gaps before comparing returns. The client refreshes once a minute while enabled. This view does not establish a complete historical dataset or a reproducible backtest.

**Gold and currency.** The [embedded charts](../../frontend/app/evidence/%5Bsymbol%5D/forex-chart.tsx) use OANDA through TradingView. A first-party saved-price link precedes each frame. The saved observation can differ in timestamp, provider and methodology. It cannot substitute for an accessible table of the chart’s historical bars.

## Comparing paused crypto windows

Select **Pause updates**, open **Compare and export**, choose a second pair and press **Compare**. The [comparison component](../../frontend/app/evidence/%5Bsymbol%5D/research-tools.tsx) matches UTC start times at the same interval. It shows each bar's open-to-close percentage change. A row qualifies only when both responses were captured at or after the end of the interval. No interpolation is applied. The synchronized window is the intersection of two observations, not a simultaneous market snapshot.

**Download snapshot JSON** asks for confirmation. The export preserves the primary series, provider, interval, currency, volume units, UTC times, capture and export times, gaps between primary bars and an incomplete flag. The optional second series contains only matching completed bars. Completion is estimated from the provider response clock and does not rule out later corrections. Check [Binance.US terms](https://www.binance.us/terms-of-use) before sharing data. This preview does not establish redistribution rights.

## Source evaluation

- [TradingView policy](https://www.tradingview.com/policies/) limits use of its chart data. The chart frame is display-only. No widget data is extracted for comparison or export.
- [Frankfurter](https://frankfurter.dev/) offers historical reference rates. A daily ECB observation has a rate date and no trading volume or intraday range. Preserve the date, identify missing publication days and retain [ECB attribution](https://www.ecb.europa.eu/services/using-our-site/disclaimer/html/index.en.html) before presenting a reference-rate series.
- [Gold API](https://gold-api.com/) describes historical access separately from current prices. The configured collector records a price and provider timestamp. A snapshot cannot establish the interval high, low or traded volume. Historical entitlement and reuse permissions remain unconfirmed.

The [source pages](../../frontend/app/market/source/%5Bsymbol%5D/page.tsx) provide text observations while historical coverage is unresolved. No equivalent OHLCV table or export is offered for these two markets.

## Local QA ? 17 December 2026

On Windows, the production build, lint and 39 Chromium tests passed. At a 390 px emulated touch viewport with reduced motion, a two-finger gesture changed the native plot canvas. Tab entered the live gold widget, Shift+Tab returned to a link, and Skip interactive chart focused the destination after the frame. The scripted EUR/USD case uses a controlled frame. A separate test combined forced colors, reduced motion and a 200% root font size. It checked page width, timestamp alignment and exported incomplete-bar flags. These checks do not establish usability on physical devices or verify the internal controls of every third-party widget.

## Follow-up checks

- [x] Add an explicit keyboard bypass before both embedded charts and a focusable destination after them.
- [x] Provide opt-in comparison and timestamped export for paused native crypto charts.
- [x] Evaluate the available gold and euro sources and document missing history and licensing evidence.
- [ ] Confirm keyboard and spoken output on NVDA and VoiceOver. Record device, browser, task, speech output and observed barriers. Neither assistive technology was available in the Windows test session.
- [ ] Recruit new and experienced users to test pinch zoom, enlarged text, forced colors and reduced motion. Record task completion and usability barriers independently of automated results.
- [ ] Verify permitted historical access and coverage before implementing any additional gold or currency export.

See [chart controls](../../frontend/e2e/pair-hub.spec.ts) and [follow-up browser tests](../../frontend/e2e/accessibility-followup.spec.ts). Automated checks alone cannot establish access for all assistive technologies.

AI disclosure - OpenAI Codex, GPT-6, frontend implementation and accessibility QA, 17 December 2026 UTC+8.
