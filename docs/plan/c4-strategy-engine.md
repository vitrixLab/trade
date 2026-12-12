# C4 — Strategy Engine Layer

Part of Directive 001: Expand `mnq-robot` to Multi-Asset AI-Filtered Engine (MNQ + Gold).

## Scope

- Implement the C++ strategy engine in `include/trading/strategy/Engine.hpp` and `src/trading/strategy/Engine.cpp`.
- Use **session VWAP supplied by the market-data producer** as the directional reference.
- Keep the AI regime/bias/risk gate and deterministic risk-manager pre-check.
- Use asset-specific stop-distance rules; do not apply MNQ point distances to Gold.

## Dependencies

- C1 (Foundation): asset config and session filter.
- C2 (AI Filter): regime/bias/risk-level input for the gate.
- C3 (Risk Manager): deterministic pre-check (daily loss, trade count, position sizing).
- Market-data producer: a valid session VWAP for the same instrument and session.

## Market-data contract

`MarketData.vwap` is a **true session volume-weighted average price**, not typical price and not a fallback estimate.

- The upstream producer is responsible for calculating session VWAP from eligible price × volume observations divided by eligible volume, using a documented session boundary and timezone.
- Typical price, `(high + low + close) / 3`, is a separate statistic. It must never be labelled or passed as VWAP.
- A missing VWAP must be represented as unavailable by the producer; do not silently substitute zero or typical price.
- The current C++ interface uses a `double` defaulting to `0.0`. The current `Engine::evaluate` implementation rejects non-finite and non-positive VWAP values before producing a signal. A future API may use `std::optional<double>` to represent absence more explicitly.
- Price and VWAP must refer to the same instrument, currency/price scale, session, and timestamp context.

## Strategy behavior

1. Validate instrument identity, current price, VWAP, and tick size.
2. Reject invalid inputs, including non-finite or non-positive current price/VWAP/tick size.
3. Run the C3 daily-loss and trade-count checks.
4. Query C2 and veto high-risk or directionally contradictory regimes.
5. Compare current price with session VWAP: above → long bias; below → short bias; equal → no signal.
6. Calculate asset-specific stop distance, bracket prices, and position size.
7. Emit a signal only when all gates pass.

The typical-price helper `computeTypicalPrice(high, low, close)` is not used as a VWAP fallback. It must remain clearly named and documented as typical price if retained.

## Core contract

- `Engine::evaluate(market_data)` → `std::optional<TradeSignal>`.
- Returns no signal when validation, risk, or AI gates fail.
- When supplied, the rejection-reason output should explain the failed gate.
- No signal is valid when required market data is missing or invalid.

## Regression acceptance tests

- Valid positive session VWAP with price above it can produce a long signal when all other gates pass.
- Valid positive session VWAP with price below it can produce a short signal when all other gates pass.
- VWAP equal to current price produces no signal.
- VWAP equal to zero, negative, NaN, or infinity produces no signal.
- Invalid current price or tick size produces no signal.
- Tests must not use typical price as a substitute for session VWAP.
- Gold stop distance remains independent of MNQ point distances.

## Definition of Done

- Header comments and this contract consistently define VWAP as true session VWAP only.
- Market-data producer documents session boundaries, timezone, and volume aggregation.
- Missing/invalid VWAP is rejected and covered by regression tests.
- C2 and C3 gates pass before any signal is emitted.
- Gold uses Gold-specific volatility scaling.
