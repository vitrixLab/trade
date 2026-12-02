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

### 2.1 US Stocks — No API Key Required

| API | Cost | Rate limit | Data | CORS | Notes |
|-----|------|------------|------|------|-------|
| **Yahoo Finance (chart)** | Free | Not published | Quotes, OHLCV, fundamentals, history | No (needs backend/cors proxy) | Unofficial endpoint; used by `usstock` Python library |
| **CNBC** | Free | Per-symbol | Fast quotes, indices | Unknown | Used by `usstock` |
| **CBOE** | Free | Not published | Full daily OHLCV history (SPX since 1975, VIX since 1990) | Unknown | CDN download |
| **SEC EDGAR** | Free | 10 req/s | As-reported XBRL financials, filings, company facts | Unknown | Official US government source |
| **FRED** | Free | Not published | Macro time series (NASDAQCOM, yields, unemployment, CPI) | Unknown | Federal Reserve Economic Data; used by workspace for NASDAQ close |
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
| Alpha Vantage | 25 req/day, 500/month | 25/day | EOD, adjusted, forex, crypto | Yes | Real-time is paid |
| Twelve Data | 8 req/min, 800/day | 8/min | Real-time US, forex, crypto | Yes | Demo key works for AAPL only; internal non-display license on free |
| Finnhub | 60 req/min | 60/min | Real-time US quotes | Yes | Key via `?token=` in URL for browser |
| Financial Modeling Prep | 250/day | 250/day | EOD, 5 years | Yes | No working demo key |
| Massive (ex-Polygon.io) | 5 req/min | 5/min | EOD, 2 years history | Yes | Unlimited historical prior-day close on free |
| Marketstack | 100/month | 100/month | EOD, 1 year | Yes | |

### 2.2 Crypto — No API Key Required

| API | Cost | Rate limit | Data | Notes |
|-----|------|------------|------|-------|
| **Binance.US public market data** | Free, no key | Endpoint-weight based per IP | Recent trades, 24h ticker, klines/candles, order book | Single venue (Binance.US); used by workspace for BTC/ETH spot trades |
| **CoinGecko Keyless Public API** | Free, no key | ~5 calls/min (shared IP pool) | Prices, market data, OHLC, trending, global stats | Attribution required; not for production |
| **CoinGecko Demo API** | Free (signup) | 100 calls/min, 10,000/month | Same as keyless + higher limits | Attribution required; 1 year daily history |
| **CoinMarketCap Public** | Free, no key | Limited subset | Market-wide, CEX and DEX | Keyless public subset available |
| **CoinCap** | Free, no key | ~200 calls/min | Assets, prices, market cap, volume | Lightweight market data |
| **Kraken public** | Free, no key | Not published | Venue OHLC | Kraken markets only |
| **DexScreener** | Free, no key | Not published | DEX prices, pairs, charts | No key needed; point-in-time snapshots |

**GitHub repositories:**
- [man-c/pycoingecko](https://github.com/man-c/pycoingecko) — Python wrapper for CoinGecko API (public and pro). MIT licensed.

**Keyed free tiers:**
- CoinMarketCap Basic: 15,000 calls/month, 50 req/min, commercial use yes, 1yr daily + 1mo intraday history
- CoinPaprika Free: 20,000 calls/month, personal use only
- CoinGecko Demo: 10,000 calls/month, 100 calls/min, attribution required

### 2.3 Gold / Precious Metals — No API Key Required

| API | Cost | Rate limit | Data | CORS | Notes |
|-----|------|------------|------|------|-------|
| **Gold API (gold-api.com)** | Free, no key | Not published | XAU/USD spot, ECB rate, Binance trades | Unknown | Used by workspace backend collector |
| **XAUS (xaus.com)** | Free, no key | 60 req/min spot (fair use) | XAU/USD spot, silver, ratios, tokenized gold, central-bank reserves, intraday, history (5y) | Yes (fully open) | MIT licensed repo; prices indicative, never simulated |
| **Minted Metal** | Free, key optional | 10 req/min anonymous; key removes limit | LBMA benchmark spot for gold, silver, platinum, palladium, rhodium | Yes (`Access-Control-Allow-Origin: *`) | Free key via email; attribution (CC BY 4.0) required |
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

| Instrument | Current source | Key required? | Notes |
|------------|---------------|---------------|-------|
| XAUUSD spot | Gold API (gold-api.com) | No | Backend collector (`backend/app/market_data.py`) |
| EURUSD | ECB via Frankfurter | No | Daily reference rate |
| BTCUSD, ETHUSD | Binance.US recent trades | No | Last-trade basis |
| NASDAQCOM | FRED (NASDAQCOM series) | No | Federal Reserve Economic Data |
| NVDA, AAPL, MSFT, AMZN, GOOGL, META, TSLA | EODHD (delayed) + iShares TOPT holdings | EODHD demo token covers 4 of 7 | Demo token: AAPL, MSFT, AMZN, TSLA; others via iShares TOPT CSV |
| Semiconductor watchlist | iShares SOXX holdings CSV | No | Ticker-filtered to `usStocks` list |
| Crypto grid (BTC, ETH, SOL, XRP, DOGE, ADA) | Binance.US | No | Spot category page |
| Crypto ticker (BNB, BCH, LTC, LINK, AVAX, DOT, XLM, HBAR) | Binance.US | No | Recent trades |

---

## 4. Recommended Additions for Featured Stocks

Given the research-only posture (no autonomous execution, human review required), the following free APIs are suitable candidates to extend coverage of the 7 featured US stocks without API keys:

### Primary recommendation: `usstock` (Python)
- **Repo:** https://github.com/pinion05/usstock
- **Covers:** NVDA, AAPL, MSFT, AMZN, GOOGL, META, TSLA + indices + FRED macro + SEC fundamentals
- **No key, no signup** — suitable for backend collector enrichment
- **MIT licensed**

### Secondary: `open-market-data` (TypeScript/CLI)
- **Repo:** https://github.com/anotb/open-market-data
- **Covers:** Yahoo Finance quotes, SEC EDGAR filings, Binance crypto, World Bank macro
- **Keyless defaults** with optional key upgrades
- **MIT licensed**, TypeScript client + MCP server

### For browser/frontend direct calls (CORS-required):
- **Twelve Data** (demo key: `apikey=demo`, works for AAPL only) — 8 req/min, 800/day
- **Finnhub** (key via `?token=`) — 60 req/min, real-time US quotes, CORS yes
- **Massive (ex-Polygon.io)** — 5 req/min free, EOD + 2 years history, CORS yes

### For gold/LBMA benchmarks:
- **XAUS** (xaus.com) — keyless, CORS open, 60 req/min spot, never simulates prices
- **Minted Metal** — LBMA benchmark spot, CORS open, free key via email, CC BY 4.0 attribution

---

## 5. License & Compliance Notes

- **MIT-licensed repos** cover code only; they do not grant rights to third-party market data. Review each provider's data reuse/redistribution terms before exposing publicly.
- **EODHD** demo token is documented in the workspace deployment report (`docs/vercel/deployment-report.md`) as covering AAPL, MSFT, AMZN, TSLA with 15–20 minute delay; other Big Tech stocks require a subscription token.
- **LBMA benchmark data** requires a licence from ICE Benchmark Administration (IBA) for redistribution. Minted Metal serves LBMA spot with CC BY 4.0 attribution; XAUS serves indicative mid-market rates.
- **CoinGecko keyless** requires attribution and is not recommended for production workloads.
- **Binance.US** public market data is exchange-terms governed; single venue only.
- All AI outputs in this workspace carry evidence classification labels (FACT / ESTIMATE / HYPOTHESIS / MODEL OUTPUT / UNKNOWN) and require human review.

---

## 6. Implementation Considerations

| Consideration | Guidance |
|---------------|----------|
| Backend (Python) | Prefer `usstock` for no-key US stock coverage; add as a collector module alongside `backend/app/market_data.py` |
| Frontend (Next.js/Vercel) | Use CORS-enabled APIs (Twelve Data, Finnhub, XAUS, Massive) via server-side API routes to avoid exposing keys in the browser |
| Rate limits | Cache responses client-side (60s+ for spot, 1h+ for daily); respect each provider's published limits |
| Fallbacks | Chain free sources: Yahoo → CNBC → SEC → FRED; if one fails, degrade gracefully |
| Provenance | Record source URL, timestamp, and staleness flag on every observation (pattern already used by `market_data.py`) |

---

*Research compiled from public sources and GitHub repositories as of 2 December 2026. Verify current terms and rate limits on each provider's website before integration.*