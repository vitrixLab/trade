# Global and Regional Data Source Registry

**Purpose:** Maintain a source-of-truth directory for macroeconomic, market, issuer and event evidence.  
**Rule:** A URL in this registry is a discovery starting point, not proof that a particular dataset was retrieved or validated.

## Source record requirements

For each retrieval record: source name, exact URL/API endpoint, publisher, dataset/series identifier, publication timestamp, observation period, retrieval timestamp (UTC and local), units, currency, frequency, revision/vintage, license/terms, transformation, and local artifact or immutable reference.

## US workspace

Use USD-denominated quotes and costs. Keep source units in the research record. EUR/USD is a USD price per euro. Index points, yields and share counts retain their own units. The US sources below include the Federal Reserve, FRED and SEC EDGAR.

## Regional background sources (Philippines, outside the USD portfolio feed)

| Domain | Source | Starting URL | Use |
|---|---|---|---|
| Monetary policy / rates / FX | Bangko Sentral ng Pilipinas (BSP) | https://www.bsp.gov.ph/ | Policy rate, monetary statistics, FX, banking and financial stability |
| Statistics | Philippine Statistics Authority (PSA) | https://psa.gov.ph/ | CPI, GDP, labor, trade and national accounts |
| Public debt / yields | Bureau of the Treasury (BTr) | https://www.treasury.gov.ph/ | Government securities, auction results, debt and fiscal data |
| Listed market / disclosures | Philippine Stock Exchange (PSE) | https://www.pse.com.ph/ | Market data, listed issuers, disclosures, trading calendar |
| Fiscal policy | Department of Finance (DOF) | https://www.dof.gov.ph/ | Fiscal policy, revenue, debt and policy announcements |
| Corporate regulation | Securities and Exchange Commission (SEC PH) | https://www.sec.gov.ph/ | Issuer filings, corporate actions and regulatory notices |

## Global — primary / institutional sources

| Domain | Source | Starting URL | Use |
|---|---|---|---|
| Global macro / forecasts | IMF | https://www.imf.org/ | WEO, financial stability, country reports |
| Development / macro | World Bank | https://www.worldbank.org/ | Global indicators and country context |
| US policy | Federal Reserve | https://www.federalreserve.gov/ | FOMC decisions, minutes, balance sheet and rates |
| US macro series | FRED | https://fred.stlouisfed.org/ | Time series; retain series IDs and vintage where relevant |
| Euro area policy | European Central Bank | https://www.ecb.europa.eu/ | Policy rates, statements and euro-area data |
| Global energy | International Energy Agency | https://www.iea.org/ | Energy market reports and outlooks |
| Global commodities | World Bank Commodity Markets | https://www.worldbank.org/en/research/commodity-markets | Commodity price series and outlook |
| US issuer filings | SEC EDGAR | https://www.sec.gov/edgar | Public-company filings and structured company data |

## Market data vendors

Vendor feeds (exchange data, broker feeds, commercial APIs, financial portals) must be separately documented with entitlement, latency, adjustment policy, coverage, usage rights and known limitations. Do not scrape or redistribute data contrary to provider terms. Prefer exchange and issuer primary disclosures for material facts.

## USD market collection

| Series | Value and observation time | Public source |
| --- | --- | --- |
| XAU/USD | Spot USD per troy ounce. The timestamp is the provider’s last price update. | [Gold API](https://gold-api.com/faqs) |
| EUR/USD | USD per euro. The ECB reference rate has a business date and may stay the same across weekends. | [Frankfurter ECB data](https://api.frankfurter.dev/v2/providers/ecb/rate/EUR/USD) |
| BTC/USD and ETH/USD | USD per coin. The timestamp identifies the most recent exchange trade. The same exchange supplies closed historical OHLCV candles. | [Binance.US market data](https://github.com/binance-us/binance-us-api-docs/blob/master/rest-api.md#market-data-endpoints) |

Run these commands from the repository root with Python 3.11 or later. All three providers offer these endpoints without an API key.

```sh
python3 -m backend.app.market_data collect
python3 -m backend.app.market_data history XAUUSD --limit 10
python3 -m backend.app.market_data bars BTCUSD 1h 2026-11-30 2026-12-01
```

The default collection runs once. Use `collect --every 60 XAUUSD BTCUSD ETHUSD` to sample intraday prices every minute while the process is running. A configured Celery worker can also run `data.collect_market_observations` independently of the browser. Allow at least 30 seconds between gold price requests. A one-time CLI collection returns a nonzero exit status for a partial or failed retrieval.

The collector stores raw quote responses, retrieval outcomes, timestamps, and distinct observations in `data/market/observations.sqlite`. Each successful candle backfill reports the number retrieved and the number newly inserted. Candle queries use a half-open UTC time range and skip unfinished candles. Gold history starts with the first locally collected spot quote.

Capture the decision's live archive view with `python3 -m backend.app.market_data capture-decision` and archive its JSON alongside the decision. It records the snapshot ID, the archive ID, the highest committed publication ID seen in a single read, and the UTC decision time sampled after that read. Capture opens the quote archive read-only and writes a receipt with a SHA-256 digest of the committed publication prefix to the adjacent `observations.decisions.sqlite` before exporting JSON. The JSON carries the same digest in `prefix_sha256`. Keep the original export in separate, write-protected storage. An archive writer who replaces both SQLite files cannot change that copy. Anyone able to replace all three files can fabricate a consistent history. The digest covers the ordered publication IDs, linked retrieval metadata, and raw payloads through the decision's publication boundary.

Replay opens both databases read-only, checks the exported snapshot fields against the receipt, and recomputes the digest on the same SQLite read snapshot used for replay. Each capture and verification scans the captured prefix. A consistent copy or relocation of both database files preserves the evidence. Publications above the captured boundary have no effect on the digest. Keep the receipt database beside the quote archive under its matching name and protect it from modification. Older receipts or exports without the digest are rejected. A new capture establishes only the current view and cannot retroactively verify a past decision.

For a snapshot with decision time `2026-12-11T12:00:00Z`, run `python3 -m backend.app.market_data history EURUSD --as-of 2026-12-11T12:00:00Z --decision-snapshot decision.json --feature-close 2026-12-10T23:59:59Z --limit 10`. A decision cutoff without its original snapshot and capture receipt has insufficient evidence.

Both cutoffs are inclusive and require UTC offsets. The feature close defaults to the decision time and must be at or before it. The reader admits successful responses in the captured publication prefix with retrieval at or before the decision and events at or before the feature close. It applies the filters before choosing the latest eligible retrieval per observation and limiting the result. Equal retrieval times are ordered by archive retrieval ID. The EUR/USD event boundary uses the UTC date of the feature close.

`observedAt` is the provider event time or reference date. Ordinary history exposes the most recent successful sighting as `retrievedAt`. It cannot establish when that value first became available. Replay reports the retrieval time of the selected vintage. `visibleBy` is the decision snapshot time, which attests that the replay reader had observed the publication by that point. The collector appends publication IDs in a separate transaction. SQLite readers can only capture committed publication IDs, so a later commit cannot change the prefix already captured for a decision. Older retrievals without committed publication IDs remain available through ordinary history. Existing timestamp-only visibility markers are ineligible for replay. The snapshot covers the SQLite archive. Historical walk-forward admission, public snapshot publication and provider publication require their own evidence.

Intraday quote timestamps retain microseconds when available. Older retrieval records retain their recorded millisecond precision. When an older gold quote recurs, the collector uses its original payload to refine the stored event time in place. Replay uses the ingestion outcome for clock validation and continues to validate payload structure. Candle backfills, provider coverage, historical instrument eligibility, delistings and price adjustments require separate evidence.

The frontend reads the atomic `latest.json` snapshot from the same directory at `GET /api/market/collection`. It checks for newly saved data once a minute while the panel is open. A failed retrieval leaves the last saved value visible with its original date and a failure label. For separate worker and frontend processes, point `MARKET_DATA_DIR` at the same persistent directory using an absolute path.

## Source quality hierarchy

1. Official regulator, central bank, exchange, statistics agency, treasury or issuer filing.
2. Recognized multilateral institution or established data provider with documented methodology.
3. Reputable financial news organization for event discovery and context.
4. Analyst commentary, social posts and forums as leads only; corroborate before use.

## Cross-check policy

- Record conflicting values rather than silently choosing one.
- Preserve revisions and publication vintages; macro series are often revised.
- Distinguish announcement date from effective date and observation period.
- Check market timezone, holidays, stale quotes and currency/unit conversions.
- Every derived metric must identify source inputs and calculation method.

### Replay time boundaries

Event time is the provider observation time. It must be at or before feature close.
Retrieval time records local receipt and must be at or before the decision.
Archive commit makes a publication readable. The captured committed prefix proves
visibility by the decision, not the exact first instant of visibility. Never infer
first visibility from retrieval. Require a separate first-visible record for historical admission.
Feature close cannot follow the decision. Apply all filters before the history limit.
Offset timestamps normalize to UTC. Reject nonzero digits beyond microseconds at
ingest and replay, including legacy payloads, to avoid rounding into an earlier window.
