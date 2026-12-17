# BSM literature, standards and empirical-validation index

**Research-only reference register · 16 December 2026**

This index supplements the synthetic numerical controls in this directory. It does not expand their evidence status: the five option cases and three-event hedge path remain authored synthetic fixtures, not historical market observations. A citation supports the stated proposition only; it does not certify this implementation, dataset, valuation or trading strategy.

## 1. Citation classes and foundational literature

| Class | Reference | Persistent identifier | Relevance and limitation |
| --- | --- | --- | --- |
| Peer-reviewed foundational article | Black, F. & Scholes, M. (1973), “The Pricing of Options and Corporate Liabilities,” *Journal of Political Economy*, 81(3), 637–654. | [DOI: 10.1086/260062](https://doi.org/10.1086/260062) | Original option-pricing framework. Cite with its assumptions; not evidence that those assumptions hold for a particular market. |
| Peer-reviewed foundational article | Merton, R. C. (1973), “Theory of Rational Option Pricing,” *The Bell Journal of Economics and Management Science*, 4(1), 141–183. | [DOI: 10.2307/3003143](https://doi.org/10.2307/3003143) | Continuous-time option-pricing theory and extensions. |
| Peer-reviewed empirical synthesis | Cont, R. (2001), “Empirical Properties of Asset Returns: Stylized Facts and Statistical Issues,” *Quantitative Finance*, 1(2), 223–236. | [DOI: 10.1080/713665670](https://doi.org/10.1080/713665670) | Return tails, extreme fluctuations and dependence; motivates tests beyond a constant-volatility diffusion. |
| Peer-reviewed econometrics | Bollerslev, T. (1986), “Generalized Autoregressive Conditional Heteroskedasticity,” *Journal of Econometrics*, 31(3), 307–327. | [DOI: 10.1016/0304-4076(86)90063-1](https://doi.org/10.1016/0304-4076(86)90063-1) | Conditional-variance modelling; a volatility model, not an option-pricing validation by itself. |
| Peer-reviewed model extension | Merton, R. C. (1976), “Option Pricing When Underlying Stock Returns Are Discontinuous,” *Journal of Financial Economics*, 3(1–2), 125–144. | [DOI: 10.1016/0304-405X(76)90022-2](https://doi.org/10.1016/0304-405X(76)90022-2) | Jump risk and a jump-diffusion extension to the continuous-path baseline. |
| Peer-reviewed empirical option research | Ulrich, M., Zimmer, L. & Merbecks, C. (2023), “Implied Volatility Surfaces: A Comprehensive Analysis Using Half a Billion Option Prices,” *Review of Derivatives Research*, 26, 135–169. | [DOI: 10.1007/s11147-023-09195-5](https://doi.org/10.1007/s11147-023-09195-5) | Large-scale empirical volatility-surface research; relevant to a later dated-chain/surface study, not a substitute for this project's own licensed data. |
| Academic textbook | Shreve, S. E. (2004), *Stochastic Calculus for Finance II: Continuous-Time Models*, Springer Finance. | [ISBN 9780387401010](https://link.springer.com/book/9780387401010) | Mathematical background for continuous-time finance. Textbook reference, not empirical evidence. |

## 2. Preprints and competing theoretical claims

Preprints must be labelled as preprints and must not be represented as peer-reviewed consensus.

| Class | Reference | Identifier | Treatment |
| --- | --- | --- | --- |
| arXiv preprint / competing derivation | Mink, M. & de Weert, F. (2022; revised 2024), “Black-Scholes-Merton Option Pricing Revisited: Did we Find a Fatal Flaw?” | [arXiv:2202.05671](https://arxiv.org/abs/2202.05671) · [DOI: 10.48550/arXiv.2202.05671](https://doi.org/10.48550/arXiv.2202.05671) | Presents a challenge concerning continuous-time self-financing and replication. Record as a contested theoretical argument; obtain independent mathematical review and compare with established literature before drawing conclusions. |
| arXiv preprint / competing interpretation | Chang, K.-P. (2026), “Stochastic Calculus and the Black-Scholes-Merton Model: A Simplified Approach.” | [arXiv:2605.07558](https://arxiv.org/abs/2605.07558) | Challenges the usual treatment of expected underlying return. Treat as a recent preprint, not an accepted correction or consensus result. |

Do not use the rhetorical strength of an abstract (for example, “refutes” or “fatal flaw”) as evidence of acceptance. Record version, submission/revision date, publication status, the exact proposition being challenged, independent responses and the disposition of the review.

## 3. Standards and conventions register

| Authority | Reference | Appropriate use in this research | Boundary |
| --- | --- | --- | --- |
| ISO | [ISO 8601-1:2019](https://www.iso.org/standard/70907.html), Date and time — Representations for information interchange — Part 1: Basic rules | Timestamp representation, UTC offsets and reproducible observation times. | Does not establish that a timestamp is the actual market observation or first-available time; preserve provenance separately. |
| ISO | [ISO 4217:2015](https://www.iso.org/standard/64758.html), Codes for the representation of currencies | Standard currency identifiers (e.g. USD) and currency metadata. | Does not define contract multipliers, settlement currency or conversion policy. |
| ISO | [ISO 10962:2021](https://www.iso.org/standard/81140.html), Securities and related financial instruments — Classification of financial instruments (CFI) code | Instrument classification as the research expands beyond one European-option fixture. | Classification is not a pricing model or contract specification; retain exchange/venue contract terms. |
| IVSC | [International Valuation Standards, effective 31 January 2025](https://ivsc.org/wp-content/uploads/2024/01/IVS-effective-31-January-2025.pdf), especially IVS 500 paragraphs 100, 120, 130, 170, 190 and 200 | Model suitability; testing; model documentation; review/challenge; calibration; valuation execution and documentation. | Apply to a valuation engagement according to its scope and intended use. Do not claim compliance merely because a unit test passes. |
| IFRS Foundation | [IFRS 13 — Fair Value Measurement](https://www.ifrs.org/issued-standards/list-of-standards/ifrs-13-fair-value-measurement/) | Fair-value concept, measurement-date and market-participant assumptions, and disclosures where IFRS 13 applies. | IFRS 13 is not a BSM formula specification, model certification or general trading-strategy approval. |

**Edition discipline:** cite the published 2025 IVS edition as the effective reference used here. A later exposure draft or proposed effective edition must be labelled as a draft until formally issued and effective. Verify the edition and paragraph numbering again when a valuation policy is adopted.

## 4. Evidence classification

Every research statement and test result should carry one of these statuses:

- **FACT — published/source-backed:** a proposition directly supported by a cited source, with its scope preserved.
- **MEASURED — observed dataset result:** calculated from identified, licensed, timestamped data with source, coverage, transformation and hash recorded.
- **SYNTHETIC — constructed fixture:** deterministic model inputs or scenario data; useful for reproducibility and controls, not market inference.
- **ANALYSIS — reasoned interpretation:** an inference whose assumptions and alternatives are stated.
- **HYPOTHESIS — testable proposition:** requires a predeclared test and acceptance criterion.
- **UNKNOWN — not established:** unavailable, unverified or not independently replicated.

A DOI, ISBN, arXiv identifier or standards reference is a locator, not an endorsement. Keep the cited source, version, exact claim and evidence status together.

## 5. Quantitative validation plan beyond the synthetic controls

### 5.1 Historical option-chain admission

Before making market-fit claims, obtain licensed and reproducible option and underlying observations. Record at minimum:

- instrument/contract identifier and classification;
- underlying, spot or forward, strike, expiry, exercise style and settlement convention;
- bid, ask, selected mark, quote condition and exclusion reason;
- quote timestamp, observation timestamp, first-available timestamp and timezone;
- rates, dividends/carry, borrow assumptions, multiplier and currency;
- venue/source, data licence, adjustment policy, coverage and immutable file hashes.

Never silently replace stale, crossed, missing or unbracketed quotes. Report the rejected population and its effect on coverage.

### 5.2 Surface and no-arbitrage diagnostics

Evaluate price monotonicity in strike, convexity across strikes, calendar consistency on a consistent forward/carry basis, butterfly/calendar arbitrage diagnostics, implied-volatility skew and term structure. Report diagnostics by expiry and moneyness, with quote quality and exclusions. Five synthetic points do not constitute a surface.

### 5.3 Calibration and out-of-sample metrics

Pre-register the calibration window, test window, quote filters and benchmark. Report MAE, RMSE, median absolute error, relative error, implied-volatility error, bid-ask-normalized error, residual distributions and coverage. Segment by expiry, moneyness, liquidity and market regime. Preserve the fitted parameters and exact input hashes. Do not tune on the held-out period.

### 5.4 Model comparison

Use common observations, market conventions and evaluation windows to compare the BSM baseline with appropriate alternatives, such as Merton jump-diffusion, Heston stochastic volatility, SABR and local-volatility approaches. These models answer different modelling questions; do not assume that one dominates for every instrument or regime. Report calibration quality, complexity, stability, residual structure and limitations.

### 5.5 Hedging and strategy evidence

A dated hedge replay must include actual rebalance timestamps, contract multiplier, spreads, fees, market impact assumptions, funding, borrow, dividends, settlement and closeout. Separate model hedge error, execution slippage, turnover, gross P&L, costs and net P&L. Add gap scenarios, stress periods and sensitivity to rebalance frequency. A pricing model's fit does not establish a profitable strategy.

### 5.6 Statistical robustness and governance

Use chronological train/calibration/test splits, rolling windows, regime and tail-event analysis, confidence intervals or bootstrap methods where appropriate, and sensitivity to data filters. Guard against look-ahead, survivorship and stale-quote bias. Require independent reproduction with a separately implemented calculation and documented reviewer, code revision, environment, tolerances and results.

## 6. Acceptance boundary for this PR

The present PR may support acceptance of a **synthetic numerical reference and boundary-validation package**, subject to independent review and dependency/navigation checks. It does not support claims of:

- historical market calibration or a validated implied-volatility surface;
- realized hedge performance or net trading profitability;
- production readiness, broker connectivity or deployment approval;
- independent Agent 2 / Agent 3 acceptance unless their actual review records are present.

The next evidence gate is a separately reviewed, licensed historical dataset and dated evaluation. Keep that work distinct from the current synthetic publication.
