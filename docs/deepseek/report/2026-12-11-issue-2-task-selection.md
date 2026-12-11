# Issue #2 review: selected task and benchmark

**Repository:** [vitrixLab/trade](https://github.com/vitrixLab/trade)  
**Issue reviewed:** [#2 — 4-week sprint: execute 12-week research plan (compressed)](https://github.com/vitrixLab/trade/issues/2)  
**Review date:** 2026-12-11  
**Model:** `opencode/deepseek-v4.1-flash-free` (DeepSeek-V4.1-Flash family)  
**Baseline revision:** `origin/main` at `6e6821c`  
**Work branch:** `fix/baseline-order-costs` at `ad70a00`  
**Selected task:** Week 2 — full-order transaction cost sizing for both baseline signals, with BUY/SELL regression tests.

## 1. Executive summary

Issue #2 remains an open umbrella for a four-week research sprint and its documentation and architecture remediation. The architecture milestone is complete, but the research sprint still has open Week 1–4 deliverables, including point-in-time data, walk-forward results, tail-risk work, and the options/volatility module.

The issue prioritizes two small correctness fixes that can be integrated independently: fixture/schema repair and full-order cost sizing. This report selects **full-order cost sizing** as the single task I am most capable of finishing now. It is deterministic, self-contained, covered by reproducible arithmetic, and does not require licensed historical data, broker access, deployment credentials, or production changes.

The fix is already implemented on `fix/baseline-order-costs` in commits `f868777` and `ad70a00`. The full proposed order notional is now passed to `compute_costs` in both strategy paths, and four regression tests pass locally. The task-level benchmark is the cost table published in issue #2: **₱33.00** for a 100-share buy at ₱100, **₱93.00** for the corresponding sell, and **₱20.08** for a one-share buy at the ₱20 minimum commission.

## 2. Issue #2 review

### 2.1 Current status

| Workstream | Issue status | Assessment |
| --- | --- | --- |
| Architecture and documentation | Complete | Architecture, request flows, data catalogue, and multitenancy readiness documents are merged; issue #33 is closed. |
| Week 1 — data foundation | Partial | Registry, provider examples, collector provenance, and sample fixtures exist. Fixture schema repairs are on a separate branch; point-in-time revision and delisting evidence is still open. |
| Week 2 — baseline strategies | Partial, cost bug fixed here | Trend and mean-reversion prototypes and an illustrative cost model exist. The cost-notional bug is fixed on this branch. No reproducible walk-forward result exists yet. |
| Week 3 — tail risk | Not verified | C++ risk engine and offline USGOLD simulation are foundations, not dated GARCH/CVaR/stress deliverables. |
| Week 4 — options and volatility | Not implemented | The BSM literature review is complete; no pricing, surface, or hedging implementation was found. |
| Validation and governance | Post-sprint | Purged validation, PBO, deflated Sharpe, portfolio ledger reconciliation, and operational recovery remain open. |

### 2.2 Why this task was selected

The cost-sizing defect is the best fit for a single, independently reviewable fix:

- The issue defines exact expected values, so success is unambiguous.
- The affected code is two small Python methods with no external dependencies.
- The change is local to `backend/app/strategies/baseline.py`; it does not require schema migrations, provider access, or deployment changes.
- It is an explicit P0 item in the 11 December execution plan for issue #2.
- It removes a materially wrong cost estimate before any walk-forward result is produced. The old code charged one unit's price, understating the illustrative 100-unit buy cost by ₱12.92 and the sell cost by ₱72.32.

The selected task does **not** validate either strategy, calibrate the cost assumptions against a real broker or venue, or produce performance results. Those remain gated on point-in-time data and a frozen experiment specification.

## 3. What I can do

### 3.1 Implementation

For both `TrendFollowingSignal.compute` and `MeanReversionSignal.compute`:

1. Determine the proposed side before calculating costs.
2. Compute the proposed quantity once (`100`, explicitly illustrative pending human sizing).
3. Format the proposed price once as a two-decimal quote.
4. Pass `float(price) * quantity` — the full order notional — to `compute_costs`.
5. Use the same quantity and quoted price in `suggested_plan`, so the cost estimate and the proposed order cannot diverge.
6. Leave HOLD signals without a proposed plan and without a cost computation.

This is the behavior now present on the branch. The cost model itself is unchanged and remains explicitly illustrative.

### 3.2 Verification

The regression suite should prove the following:

- Both strategies produce the correct BUY cost for a 100-share order at ₱100.
- Both strategies produce the correct SELL cost for the same order, including sell-side tax.
- The plan quantity, quoted price, and cost calculation refer to the same order.
- A one-share order still uses the minimum commission.
- A HOLD signal does not call the cost model and does not produce a proposed plan.
- The tests fail against the old one-unit calculation.

### 3.3 Files and commands

| Item | Path or command |
| --- | --- |
| Strategy fix | `backend/app/strategies/baseline.py` |
| Regression tests | `backend/tests/test_baseline_costs.py` |
| Cost model under test | `backend/app/strategies/cost_model.py` |
| Targeted test command | `cd backend && python -m unittest tests.test_baseline_costs -v` |

### 3.4 Current branch evidence

The branch `fix/baseline-order-costs` contains:

- `f868777` — `fix(research): cost baseline signals using full order notional`
- `ad70a00` — `fix(research): match cost estimates to the proposed price`
- `backend/tests/test_baseline_costs.py` — four passing regression tests

Local run on Windows with Python 3.12:

```text
Ran 4 tests in 0.005s

OK
```

The four tests were:

```text
test_both_strategies_cost_the_full_buy_and_sell_orders ... ok
test_hold_has_no_proposed_order_or_transaction_cost ... ok
test_sell_cost_uses_the_price_quoted_in_the_plan ... ok
test_single_unit_buy_still_uses_minimum_commission ... ok
```

The targeted tests use only the Python standard library. The full backend suite was not run locally because this workstation is missing `sqlalchemy`, `PyJWT`, and `jsonschema`; those import failures are environment issues, not failures in the selected tests. The repository's Linux CI backend job remains the authority for the full suite.

## 4. Official benchmark

### 4.1 Task benchmark — authoritative for this fix

These values come directly from issue #2 and `docs/ISSUE_REMEDIATION_PLAN.md`. They use the repository's illustrative PSE cost model:

| Case | Formula | Old one-unit calculation | Required result | Actual result | Status |
| --- | --- | --- | --- | --- | --- |
| Buy 100 shares at ₱100 | ₱10,000 notional | ₱20.08 | ₱33.00 | ₱33.00 | Pass |
| Sell 100 shares at ₱100 | ₱10,000 notional | ₱20.68 | ₱93.00 | ₱93.00 | Pass |
| Buy 1 share at ₱100 | ₱100 notional | ₱20.08 | ₱20.08 | ₱20.08 | Pass |

Component reconciliation for the 100-share order:

| Component | Buy | Sell |
| --- | ---: | ---: |
| Commission (0.25%, minimum ₱20) | ₱25.00 | ₱25.00 |
| Exchange fee (0.01%) | ₱1.00 | ₱1.00 |
| Spread (5 bps) | ₱5.00 | ₱5.00 |
| Slippage (2 bps) | ₱2.00 | ₱2.00 |
| Sell-side tax (0.6%) | ₱0.00 | ₱60.00 |
| **Total** | **₱33.00** | **₱93.00** |

The measured values were produced by:

```powershell
cd backend
python -c "from app.strategies.cost_model import DEFAULT_COST_MODEL as m; print(m.compute_costs(10000, is_buy=True)); print(m.compute_costs(10000, is_buy=False)); print(m.compute_costs(100, is_buy=True))"
```

### 4.2 Model benchmark — vendor-reported context only

The following is DeepSeek's published benchmark data for the DeepSeek-V4.1-Flash family. It is included because it was requested, not because it establishes correctness on this repository task. The authoritative benchmark for this fix is the task table above.

| Benchmark | DeepSeek-V4.1-Flash (Sep 2026) | DeepSeek-V4.1-Flash-1017 | Relevant to this work |
| --- | ---: | ---: | --- |
| DeepSWE v1.1 (resolved) | 74.2 | 77.0 | Repository-level software engineering |
| Terminal-Bench 4.0 (Pass@1) | 31.2 | 42.3 | Agentic terminal tasks |
| Terminal-Bench 2.1 (Pass@1) | 90.6 | — | Agentic terminal tasks |
| NL2Repo-Bench | 65.4 | 68.2 | Repository construction |
| ProgramBench | 20.3 | 29.1 | Program synthesis |
| GPQA Diamond | 90.9 | — | Scientific reasoning |
| HLE (without tools) | 36.8 (39.1 text-only) | 42.6 (44.0 text-only) | Hard reasoning |
| Codeforces rating | 3471 | — | Algorithmic coding |
| Automation-Bench | 54.8 | 60.5 (v1.0.6) | Automation |
| Agents' Last Exam | 31.8 | 35.4 | Long-horizon agent tasks |

Sources:

- DeepSeek API change log: <https://api-docs.deepseek.com/updates>
- DeepSeek-V4.1-Flash model card: <https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash>
- DeepSeek-V4.1-Flash-1017 model card: <https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1017>

Caveats stated by the vendor or evident from the published setup:

- Results are vendor-reported, use maximum reasoning effort, `temperature=1.0`, and `top_p=0.95`.
- Coding and agentic scores are harness-dependent. The 1017 headline rows use Claude Code for Terminal-Bench 4.0 and Mini-SWE-V2 for DeepSWE v1.1.
- DeepSeek reports no SWE-bench Verified, SWE-bench Pro, or LiveCodeBench score for V4.1 Flash. Any such number should not be attributed to this model.
- Model benchmarks measure general capability. They are not evidence that a particular repository fix is correct. The cost regression tests are the task-level proof.

## 5. Scope, limitations, and next steps

### In scope

- Correct cost notional in both baseline signal paths.
- Keep the proposed quantity, quote, and cost estimate consistent.
- Add deterministic regression coverage for BUY, SELL, minimum commission, and HOLD.
- Record the evidence and benchmark in this report.

### Out of scope

- Calibrating commission, spread, slippage, tax, financing, or market-impact assumptions.
- Strategy walk-forward or out-of-sample performance.
- Point-in-time data, survivorship-bias evidence, or dataset manifests.
- GARCH, CVaR, historical stress scenarios, options pricing, or hedging.
- Any production, broker, or live-execution capability.

### Recommended next steps

1. Review and merge the `fix/baseline-order-costs` branch after CI passes.
2. Update the Week 2 checkbox in issue #2 with the merged commit, PR, CI run, and the benchmark table above.
3. Proceed to the experiment-manifest and point-in-time dataset gates before running walk-forward tests.
4. Keep the cost model labeled illustrative until venue- or broker-specific fee evidence is recorded.

## 6. Reproduction checklist

- [x] Reviewed issue #2 and the relevant remediation plan.
- [x] Identified one bounded task with an explicit pass/fail benchmark.
- [x] Inspected the affected strategy and cost-model code.
- [x] Confirmed the full-order notional is used in both strategy paths.
- [x] Ran the targeted regression tests: 4 passed.
- [x] Reconciled the buy, sell, and minimum-commission benchmark values.
- [x] Recorded model-level benchmarks separately with vendor caveats.
- [x] Documented the local environment limitation and CI authority.
- [x] Confirmed no live execution capability is introduced.

---

**Status:** The selected task is implemented on `fix/baseline-order-costs` and locally verified. Merge and CI evidence remain pending. This report is a research and engineering artifact, not trade authorization or evidence of strategy profitability.
