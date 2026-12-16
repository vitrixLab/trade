# Portfolio simulation and market stress checks

Run the synthetic research candidate for [#77](https://github.com/vitrixLab/trade/issues/77) from the repository root with Python 3.11 or later. The tool uses only the standard library. The [development PR](https://github.com/vitrixLab/trade/pull/85) targets `develop`.

```sh
python -B -m tools.research_portfolio_simulation --seed 20261216 --paths 2000 --observations 252 --users 4000 --output portfolio-simulation.json
python -B -m unittest discover -s tests -p "test_research_portfolio_simulation.py" -v
python -B -m unittest discover -s tests -p "test_market_scenarios.py" -v
```

Use `--output` for saved reports. Shell redirection can truncate an existing report before Python starts. The CLI computes and serializes the complete JSON first. It writes a unique sibling, flushes and syncs it, then calls `os.replace`. Failed writes or renames remove the staged file. On POSIX, new files use mode 0666 filtered by the process umask and replacements retain the previous mode bits. This does not copy ownership or ACLs. Without `--output`, JSON goes to stdout.

## Execution and evidence

1. **P0** compares the observed instruments against a two-name universe at day 10. It checks observation and availability dates, duplicate keys, missing prices, stale observations and exclusion of a later delisting. Expected fault labels are separate from the detector inputs.
2. **P1** checks five fixed control cases against leverage, drawdown, review and data rules. P0 and P1 failures stop execution. Add `--max-leverage 0.5` to make the normal fixture fail. Expect exit 1, a diagnostic on stderr, no later simulation and an unchanged output file.
3. **P2** preserves the original one-year Gaussian return experiment and adds `stages[2].markets`. The original path uses `--observations` steps. The market model uses 12 monthly steps per path, independent of that setting. The default annual cost is 0.015. The original path deducts a simple pro rata cost and the monthly model uses continuous cost plus turnover.
4. **P3** samples synthetic completion, trust and conversion indicators for two arms. The variant receives the extra user when the total is odd. No customer observations enter the experiment.

Keep the JSON with the Git revision. It records the input configuration, Python version, SHA-256 of both Python sources, model version and seeds. Relative to the CLI seed, the original path uses +1, product metrics +2, markets +3 and Morris trajectories +4. Compare bytes only with matching code, interpreter and environment.

## Market design

The [Federal Reserve stress scenario overview](https://www.federalreserve.gov/publications/2025-stress-test-scenarios.htm) illustrates joint macroeconomic and market stress. All assumptions and coefficients here are invented for testing. No regulatory scenario values or market data are imported.

[Scenario definitions](../../../tools/market_scenarios.py) cover baseline, expansion, recession, stagflation, a rate shock, funding stress and a currency shock. Each scenario fixes annual growth, inflation, yield and credit spread changes, foreign-currency movement, volatility scale and trading cost. Growth, inflation and FX use log changes. A positive FX move raises the domestic value of the foreign asset. Yield and spread changes use absolute decimal units.

Monthly demand, price, currency and funding innovations are independent standard normals. Shared factor exposures generate dependence across assets. A single optional jump affects equities, FX, credit and commodities in the same randomly selected month. The portfolio holds domestic and foreign equities (30% and 20%), government bonds (20%), credit (15%), commodities (10%) and cash (5%). These weights are test fixtures.

- Monte Carlo samples uncertain paths because drawdowns and turnover depend on the order of shocks. Conditional on a draw, asset multipliers, portfolio accounting, controls and rebalancing are deterministic. Prices are exogenous. There is no equilibrium solve, order book, strategic interaction, default recovery or endogenous liquidity feedback.
- Each month starts at target weights. Gross wealth compounds the weighted asset multipliers. Net wealth also pays continuous annual drag and trading basis points times one-way turnover (half the absolute weight drift summed across assets). There is no initial or final rebalance charge. Real wealth divides net wealth by the compounded price index. Drawdown uses monthly net wealth, starting at one.
- Common random numbers pair each scenario and parameter change with the same baseline shocks, reducing noise in differences. The scenarios have no assigned real-world probabilities.
- To sample jumps, draw a latent variable from an equal mixture of N(0,1) and N(−3,1). A value below −3 triggers a crash. Weight each path by the target N(0,1) density divided by the mixture density, `2 / (1 + exp(-3z - 4.5))`. Normalize by total weight. Use the weighted event mass, never the raw proposal count. The worst 5% mean includes the exact fractional weight at the cutoff.
- Path variation describes randomness under fixed assumptions. To examine uncertainty about the assumptions, the baseline sweeps annual cost, government bond duration and jump severity. A four-level Morris screen takes four randomized trajectories with normalized step 2/3. It reports mean absolute elementary effects and their standard deviations for mean real return. The ranking depends on the chosen input ranges. It does not bound model error.

## Reproduction example

Windows, Python 3.12.5, `synthetic-macro-v1`, 2,000 paths per scenario. The first three result columns use seed 20261216. The final column repeats the drawdown check with seed 20261217. A breach means maximum monthly net drawdown strictly above 20%.

| Scenario | Mean real return | Mean of worst 5% | Breach share | Second seed breach share |
| --- | ---: | ---: | ---: | ---: |
| Baseline | 2.85% | −15.39% | 0.48% | 0.55% |
| Expansion | 3.78% | −12.12% | 0.10% | 0.12% |
| Recession | −0.24% | −25.55% | 12.87% | 12.53% |
| Stagflation | −14.41% | −34.88% | 22.48% | 21.51% |
| Rate shock | −8.02% | −24.36% | 6.51% | 7.20% |
| Funding stress | −2.74% | −34.41% | 30.09% | 30.91% |
| Currency shock | −2.13% | −19.43% | 1.92% | 1.61% |

The proposal generated 468 and 534 jumps. Weighted jump masses were 0.122% and 0.149% against the assumed Gaussian mass of 0.135%. Effective sample sizes were about 1,132 and 1,050. Changing seeds checks numerical stability. It provides no independent evidence about actual markets.

## Before closed beta

- [x] Verify deterministic replay, asset accounting, shock direction, analytic tail mass, fault detection, prerequisite failures and atomic file handling in [the regression suite](../../../tests/test_market_scenarios.py).
- [ ] Freeze scenario coefficients, evaluation criteria, benchmark and dated calibration and holdout windows before examining holdout results.
- [ ] Independently replay licensed point-in-time observations. Compare predicted and observed breach frequencies, tail losses, costs and cross-asset dependence on untouched periods including stress windows. Record discrepancies and failed checks in #77.
- [ ] Review correlated liquidity loss and execution costs with the risk owner. Fixed market impact and friction assumptions can materially understate losses when several markets become difficult to trade together.

## Required next evidence before real validation

- Admit a versioned, licensed, point-in-time dataset with source, event time, availability time, retrieval time, timezone, revision history and instrument lifecycle.
- Reconcile corporate actions, delistings, contract rolls, missingness, duplicates and stale values.
- Define chronological train/validation/test windows and a frozen benchmark before parameter selection.
- Model commissions, spread, slippage, market impact, borrow, financing, taxes and capacity using instrument- and venue-specific evidence.
- Run walk-forward and regime/stress analysis; report net performance, drawdown, tail loss, turnover, exposure and uncertainty.
- For customer tests, obtain privacy/product approval, pre-register primary metrics and guardrails, calculate power, randomize eligible users and report confidence intervals and adverse outcomes.

## Repository context

This is a standalone research tool. It does not modify the existing futures simulator, BSM implementation, API, frontend, account data or order workflow. It is intended to become a reproducible portfolio-level validation fixture under the planning work in [issue #77](https://github.com/vitrixLab/trade/issues/77).

See [AI transparency and revision history](AI-TRANSPARENCY.md).
