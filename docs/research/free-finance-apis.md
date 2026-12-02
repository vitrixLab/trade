# Free Finance API Research — Featured Instruments

**Date:** 2 December 2026  
**Scope:** Featured stocks, crypto pairs, gold, and Nasdaq index tracked by the `trade` research workspace  
**Source:** Public web research + GitHub repositories (keyless / free-tier APIs only)

---

## 1. Featured Instruments

The workspace tracks the following instrument sets (see `frontend/lib/spot-prices.ts`):

### US Stocks (`usStocks`)

| Symbol | Label | Market |
|--------|-------|--------|
| NVDA | NVIDIA | NASDAQ |
| AAPL | Apple | NASDAQ |
| MSFT | Microsoft | NASDAQ |
| AMZN | Amazon | NASDAQ |
| GOOGL | Alphabet | NASDAQ |
| META | Meta | NASDAQ |
| TSLA | Tesla | NASDAQ |

Plus the Nasdaq Composite index (`NASDAQCOM`) via FRED.

### Crypto (grid + ticker)

| Grid pairs | Ticker pairs |
|------------|--------------|
| BTCUSD, ETHUSD, SOLUSD, XRPUSD, DOGEUSD, ADAUSD | BNBUSD, BCHUSD, LTCUSD, LINKUSD, AVAXUSD, DOTUSD, XLMUSD, HBARUSD |

### Gold & FX

| Symbol | Label | Source |
|--------|-------|--------|
| XAUUSD | Gold spot USD/troy oz | Gold API |
| LBMA_GOLD_AM | LBMA Gold Price AM | Metals.Dev |
| LBMA_GOLD_PM | LBMA Gold Price PM | Metals.Dev |
| EURUSD | ECB daily reference | Frankfurter |

### Config assets (`config/config.yaml`)

| Symbol | Market |
|--------|--------|
| MNQ | Micro E-mini Nasdaq futures |
| MGC | Micro Gold futures |
| GC | Gold futures |

---

## 2. Free / Keyless Finance APIs

### 2.1 US Stocks and Indices

**Keyless sources**

| API | Cost | Rate limit | Data | CORS | Notes |
|-----|------|------------|------|------|-------|
| **Yahoo Finance (chart)** | Free | Not published | Quotes, OHLCV, fundamentals, history | No (needs backend/cors proxy) | Unofficial endpoint; used by `usstock` Python library |
| **CNBC** | Free | Unverified | Quotes, indices | Unknown | Used by `usstock` |
| **CBOE** | Free | Not published | Full daily OHLCV history (SPX since 1975, VIX since 1990) | Unknown | CDN download |
| **SEC EDGAR** | Free | 10 req/s | As-reported XBRL financials, filings, company facts | Unknown | Official US government source |
| **FRED graph CSV** | Free, no key | Unverified for CSV | Nasdaq Composite daily close in index points | Unknown | The workspace reads the graph export. FRED's observations API requires a key. Nasdaq pre-approval applies to public display of this series. [API keys](https://fred.stlouisfed.org/docs/api/api_key.html) · [Series terms](https://fred.stlouisfed.org/series/NASDAQCOM) |
| **Stooq** | Free | Not published | CSV daily prices | Blocked by browser check | Not usable from frontend directly |
| **IEX Cloud** | Shut down (Aug 2024) | N/A | None | N/A | No longer usable |

**GitHub repositories:**
- [pinion05/usstock](https://github.com/pinion05/usstock) — Free, no-API-key US stock data for Python. Multi-source (Yahoo/CNBC/CBOE/SEC/stockanalysis/Treasury/FRED), requests-only. Covers quotes, charts, financial statements, news, indices, Fear & Greed. MIT licensed.
- [zyhe16/top-us-stock-tickers](https://github.com/zyhe16/top-us-stock-tickers) — Daily-updated US stock ticker CSVs from Nasdaq, S&P 500 constituents, free public HTTPS API at `top-us-stock-tickers.zyhe.me`. 120 req/60s, no key. MIT licensed.
- [anotb/open-market-data](https://github.com/anotb/open-market-data) — Read-only data layer for stocks, SEC filings, crypto, macro. Keyless sources: SEC EDGAR, Yahoo Finance, Binance, World Bank, CoinGecko. TypeScript client + CLI + MCP server. MIT licensed.
- [kalilurrahman/stock-market-data-hub](https://github.com/kalilurrahman/stock-market-data-hub) — Consolidated daily OHLCV for 16 tickers including AAPL, NVDA, MSFT, META. MIT licensed.

**Keyed free tiers (require signup, no credit card):**

| API | Free tier | Rate limit | Data | CORS | Notes |
|-----|-----------|------------|------|------|-------|
| Alpha Vantage | Standard free key | 25 requests/day | Raw daily stock prices, forex, crypto | Yes | The daily adjusted stock endpoint is premium. [Free quota](https://www.alphavantage.co/support/api-key/) · [Daily adjusted endpoint](https://www.alphavantage.co/documentation/#dailyadj) |
| Twelve Data | Basic | 8 credits/min, 800 credits/day | US equities, forex, crypto | Yes | Basic covers internal non-display use. Venture lists external display for client-facing apps. [Business plans](https://twelvedata.com/pricing-business) |
| Finnhub | Personal free key | 60 requests/min | US quotes | Yes | Sharing data or derived results with third parties requires Finnhub's written approval. [Terms](https://finnhub.io/terms-of-service) |
| Financial Modeling Prep | 250/day | 250/day | EOD, 5 years | Yes | No working demo key |
| Massive (ex-Polygon.io) | Individual Basic | 5 requests/min | EOD, 2 years of history | Yes | Display to anyone else, including testers, requires a Business subscription. [Display policy](https://massive.com/knowledge-base/article/which-plan-do-i-need-to-show-massive-data-in-my-app) |
| Marketstack | 100/month | 100/month | EOD, 1 year | Yes | |

### 2.2 Crypto

**Keyless sources**

| API | Cost | Rate limit | Data | Notes |
|-----|------|------------|------|-------|
| **Binance.US public market data** | Free, no key | Endpoint-weight based per IP | Recent trades, 24h ticker, klines/candles, order book | Single venue for the dashboard's USD pairs and the collector's BTCUSD and ETHUSD trades. |
| **CoinGecko Keyless Public API** | Free, no key | ~5 calls/min (shared IP pool) | Prices, market data, OHLC, trending, global stats | Attribution required; not for production |
| **CoinMarketCap Public** | Free, no key | Limited subset | Market-wide, CEX and DEX | Keyless public subset available |
| **Kraken public** | Free, no key | Not published | Venue OHLC | Kraken markets only |
| **DEX Screener** | Free, no key | 300 requests/min for pair lookups, 60/min for token profiles | DEX prices and pair snapshots | Limits depend on the endpoint. [API reference](https://docs.dexscreener.com/api/reference) |

**GitHub repositories:**
- [man-c/pycoingecko](https://github.com/man-c/pycoingecko) — Python wrapper for CoinGecko API (public and pro). MIT licensed.

**Keyed free tiers:**

- CoinCap v3 requires an API key for the free plan. It allows 5 calls/min and 500 credits/month. [CoinCap pricing](https://splash.coincap.io/pricing)
- CoinMarketCap Basic: 15,000 calls/month, 50 req/min, commercial use yes, 1yr daily + 1mo intraday history
- CoinPaprika Free: 20,000 calls/month, personal use only
- CoinGecko Demo: 10,000 calls/month, 100 calls/min, one year of daily history, attribution required

### 2.3 Gold / Precious Metals

| API | Cost | Rate limit | Data | CORS | Notes |
|-----|------|------------|------|------|-------|
| **Gold API (gold-api.com)** | Free, no key | Not published | XAU/USD spot | Unknown | Supplies the gold observation in the collector and the dashboard. |
| **Metals.Dev** | Key required. LBMA moves to paid plans on 1 January 2027. | Plan quota | Separate USD/troy oz LBMA Gold Price AM and PM fields | Server-side | The dashboard reads the authority endpoint with `authority=lbma`. [Endpoint and plan change](https://metals.dev/docs) |
| **XAUS (xaus.com)** | Free, no key | 60 req/min spot (fair use) | XAU/USD spot, silver, ratios, tokenized gold, central-bank reserves, intraday, history (5y) | Yes (fully open) | MIT licensed repo; prices indicative, never simulated |
| **Minted Metal** | Free, key optional | 10 requests/min anonymously | Precious metal prices, including current and previous gold prices | Yes | The gold fields do not identify both auction sessions. The provider requests CC BY 4.0 attribution. [API documentation](https://mintedmetal.com/api/) |
| **Standard Bullion** | Free, key optional | 120 req/min IP without key | Live bid/ask, 15-min intraday, daily since 2011, monthly since 1833 | Unknown | Free key raises to 300 req/min + webhooks |
| **MetalCharts Metals API** | Free tier | 200 req/month, 10/min per key | Live spot for 11 metals, COMEX/Shanghai data | Unknown | Free requires credit link; JSON or CSV |
| **goldapi.dev** | Free tier | 100 req/hour | Live spot for gold/silver/copper/platinum/palladium, 166 currencies | Unknown | Free requires visible link; commercial use permitted |

**GitHub repositories:**
- [misix-git/xaus-api](https://github.com/misix-git/xaus-api) — API for XAU/USD gold prices, historical data, gold market data. No API key required. MIT licensed.
- [sru-codes/gold-api](https://github.com/sru-codes/gold-api) — Self-hosted, Railway-ready JSON API for gold spot (XAU/USD), USD/INR FX, daily bars, macro/news. Keyless by default. MIT licensed.
- [omkarcloud/gold-price-api](https://github.com/omkarcloud/gold-price-api) — Gold futures from CME. 100 free req/month. Requires API key from omkar.cloud.

### 2.4 Multi-Source Aggregators (Single Library, Multiple Free Sources)

| Library | Language | Free sources | Key requirement | Notes |
|---------|----------|--------------|-----------------|-------|
| `usstock` (pinion05/usstock) | Python | Yahoo, CNBC, CBOE, SEC, stockanalysis, Treasury, FRED | None | No keys, no signups, no accounts |
| `open-market-data` (anotb/open-market-data) | TypeScript/CLI | SEC EDGAR, Yahoo Finance, Binance, World Bank, CoinGecko, FRED, Finnhub | Optional keys for FRED/CoinGecko/Finnhub | Normalized output + provenance; MCP server available |

---

## 3. Currently Used by the Workspace

The Python collector saves four instruments. The Next.js market route fetches dashboard quotes separately. [Collector feeds](../../backend/app/market_data.py) · [Dashboard route](../../frontend/app/api/market/prices/route.ts) · [Holdings and Nasdaq sources](../../frontend/lib/market-reference.ts)

| Instrument | Current source | Key required? | Notes |
|------------|---------------|---------------|-------|
| XAUUSD spot | Gold API | No | Collector and dashboard, USD per troy ounce |
| EURUSD | ECB via Frankfurter | No | Collector, daily USD per EUR reference rate |
| BTCUSD, ETHUSD | Binance.US recent trades | No | Collector, latest trade for each USD pair |
| LBMA Gold Price AM and PM | Metals.Dev `/v1/metal/authority` | Yes, `METALS_DEV_API_KEY` | Dashboard reads `lbma_gold_am` and `lbma_gold_pm`. The response timestamp identifies the provider snapshot. |
| NASDAQCOM | FRED `/graph/fredgraph.csv` | No for this export | Dashboard shows the index close in points with its trading date. Public display requires Nasdaq pre-approval. [Series terms](https://fred.stlouisfed.org/series/NASDAQCOM) |
| NVDA, AAPL, MSFT, AMZN, GOOGL, META, TSLA | EODHD delayed quotes and iShares holdings | EODHD token. Holdings CSVs are keyless. | In demo mode the route requests AAPL, MSFT, AMZN and TSLA. It also considers dated holdings prices for matching symbols, keeping the observation with the latest date or timestamp. |
| Semiconductor watchlist | iShares SOXX holdings CSV | No | Includes all qualifying USD equity rows with valid tickers and prices. The seven-stock filter applies only to TOPT. |
| Crypto grid and ticker | Binance.US `/api/v3/trades` | No | The dashboard requests the latest trade for each of the 14 USD pairs in section 1 and displays the exchange trade time. |

---

## 4. Candidate Sources for the Dashboard and Collector

### US equity research

For internal Python research, `usstock` offers keyless access to unofficial Yahoo Finance and CNBC quotes. The TypeScript library `open-market-data` also exposes Yahoo Finance quotes and SEC fundamentals. Check the underlying feed's terms before selecting it for the public dashboard. [usstock](https://github.com/pinion05/usstock) · [open-market-data](https://github.com/anotb/open-market-data)

For public US quotes, Twelve Data lists external display on Venture, Massive requires a Business subscription, and Finnhub requires written permission to share data. Confirm coverage of the chosen feed under the project's agreement. Keep any private provider key in the Next.js server route and have the browser request the same-origin `/api/market/prices` endpoint. [Twelve Data business plans](https://twelvedata.com/pricing-business) · [Massive display policy](https://massive.com/knowledge-base/article/which-plan-do-i-need-to-show-massive-data-in-my-app) · [Finnhub terms](https://finnhub.io/terms-of-service)

### Gold spot and LBMA auctions

XAUS is a candidate for indicative XAU/USD spot. For the two benchmark rows, use a source that explicitly identifies each LBMA auction. Metals.Dev provides those fields and moves them to paid plans on 1 January 2027. Minted Metal's current and previous prices do not establish which AM and PM auctions they represent. Show an unavailable value for any session without a verified observation. [XAUS price basis](https://github.com/misix-git/xaus-api) · [Metals.Dev authority endpoint](https://metals.dev/docs) · [Minted Metal API](https://mintedmetal.com/api/)

---

## 5. License & Compliance Notes

- **Software licences** cover the library code. Public display and redistribution of the underlying data depend on the provider and exchange terms.
- **Nasdaq Composite** is tagged “Copyrighted: Pre-Approval Required” by FRED. Public-display approval for this dashboard is unverified. [NASDAQCOM series terms](https://fred.stlouisfed.org/series/NASDAQCOM)
- **EODHD** demo token is documented in the workspace deployment report (`docs/vercel/deployment-report.md`) as covering AAPL, MSFT, AMZN, TSLA with 15–20 minute delay; other Big Tech stocks require a subscription token.
- **LBMA Gold Price** is administered by ICE Benchmark Administration. Verify that the licence covers redistribution of the AM and PM settings before publishing them. [ICE benchmark licensing](https://www.ice.com/iba/lbma-precious-metals)
- **CoinGecko keyless** requires attribution and is not recommended for production workloads.
- **Binance.US** public market data is exchange-terms governed; single venue only.
- All AI outputs in this workspace carry evidence classification labels (FACT / ESTIMATE / HYPOTHESIS / MODEL OUTPUT / UNKNOWN) and require human review.

---

## 6. Implementation Considerations

| Consideration | Guidance |
|---------------|----------|
| Backend (PythonAnywhere Free) | Check the actual upstream hostname against the outbound allowlist before relying on a collector or any of its fallbacks. [PythonAnywhere allowlist](https://www.pythonanywhere.com/whitelist/) |
| Frontend (Next.js/Vercel) | Fetch entitled feeds server-side. Browser CORS support is unnecessary for those upstream requests. |
| Rate limits | Share cached results across viewers. Budget for the endpoint's credit cost per symbol, the number of symbols, the polling interval and retries. |
| Equity quote fallbacks | Require the same ticker, currency and per-share unit. Label a delayed quote or dated holdings price with its source, basis and observation time or date. If no suitable observation exists, show the price as unavailable. SEC filings supply fundamentals and FRED's NASDAQCOM supplies an index level in points. [SEC EDGAR data](https://www.sec.gov/search-filings/edgar-application-programming-interfaces) · [FRED series](https://fred.stlouisfed.org/series/NASDAQCOM) |
| Provenance | Keep the instrument, source, unit, price basis and observation date or time with the value. Record retrieval time separately so fetching a prior close again preserves its original trading date. |

For internal collection on Twelve Data Basic, seven stocks at one credit each cost **2,730 credits** when polled every minute over a 390-minute session. A five-minute interval gives 78 polls at seven credits each, or **546 of the 800 daily credits**. Each poll uses seven of the eight credits available in that minute. [Credit accounting](https://support.twelvedata.com/en/articles/5615854-credits) · [Basic limits](https://twelvedata.com/pricing-business)

---

*Research compiled from public sources and GitHub repositories as of 2 December 2026. Verify current terms and rate limits on each provider's website before integration.*
