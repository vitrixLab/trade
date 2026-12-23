# Synthetic review protocol

**Proposed evaluation · 12 December 2026.** The cases specify expected results. The existing local replay covers only the synthetic worker paths described in the [architecture record](architecture.md). Tier controls, character progression, model-backed coaching and the behavioral comparison await implementation and independent review.

## Reproduction record

For each [case](review-cases.csv), save the case ID, date in UTC, exact code and document SHAs, input hashes, policy and rubric versions, workspace and member aliases, tier, mode, specialist, expected and observed result, pass/fail/blocked status, reviewer and evidence reference. Use synthetic identities. For a blocked case, name the missing dependency and owner. Preserve all attempts including failures. Report handoffs under [#42](https://github.com/vitrixLab/trade/issues/42#canonical-progress-report-contract).

1. Start with the reviewed [#43 evidence bundle](https://github.com/vitrixLab/trade/issues/43#issuecomment-7624616791), SHA-256 `db0963338e3b970ee606b741258f6bb4676977961550439f346aaa06e5a62f4f`. Keep the clean reader at `3ba97898c2665ef540529a76900ed0b65a6a64ca` separate from the UI at `13c1b5baff55684955867139906368993502fb6c`. Follow the UI checkout’s `frontend/docs/WORKER_RUNS.md`.
2. Run verified and divergent fixtures, then repeat while a run is pending. Check queue state, elapsed time, candidate count, reviewer prompt and the SHA-256 of each archive, receipt and decision download. Force a missing status response. A retry must produce a fresh result without displaying a prior candidate.
3. For proposed functionality, use two synthetic workspaces with distinct owners and reviewers. Hold source files, cutoffs, constraints and calculation version fixed. Repeat the same scenario in plain mode and with each available specialist for Go, Pro and Ent. Vary one preference at a time. Compare the structured numerical values, verdicts, references and warnings before judging the wording.
4. Repeat with stricter confirmed constraints, expired preferences, a revoked seat, changed workspace, duplicate request and an unauthorized export. Record the exact operation refused and confirm the other workspace saw no data.

## Hand calculations

**Order costs in USD.** The [synthetic model](../../../backend/app/strategies/cost_model.py) applies 5 basis points of spread and 2 of slippage per side to the rounded quote times quantity. It excludes broker commissions, exchange fees and taxes. See the [four order paths](../../../backend/tests/test_baseline_costs.py).

| Price × quantity | Commission | Exchange | Spread | Slippage | Sell tax | BUY total | SELL total |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 50 × 100 | 0.00 | 0.00 | 2.50 | 1.00 | 0.00 | 3.50 | 3.50 |
| 100 × 100 | 0.00 | 0.00 | 5.00 | 2.00 | 0.00 | 7.00 | 7.00 |

At USD 50 per share, a flat-price simulated round trip for 100 shares costs USD 7.00 and yields net P&L of −USD 7.00. HOLD incurs no fill costs. Historical results require a dated fee schedule.

**Tail loss.** Use four equally likely one-period losses in USD, ordered from best to worst as −10, 0, 10, 30. A negative loss is a gain. At 75% confidence the worst 25% contains only 30, so CVaR is 30. At 60% confidence the worst 40% contains all of 30 and 15 percentage points of 10. The weighted mean is `(0.25 × 30 + 0.15 × 10) / 0.40 = 22.50`. The examples use small confidence levels to make the tail visible. [Q1 method](evidence.md#methods-and-governance)

In this fixture the policy vetoes a loss **strictly above** its cap. At 75%, a USD 30 cap passes this single test. A USD 29.99 cap blocks. With a workspace cap of 30 and a confirmed narrower cap of 25, use 25 and block. A requested 40 leaves the effective cap at 30. A missing required policy blocks the proposal. Other portfolio vetoes remain binding even when this test passes.

## Proposed behavioral comparison

**Hypothesis.** An optional character may improve recognition of invalid evidence while preserving appropriate abstention. A change in time spent or number of sessions alone cannot demonstrate improved review.

- **Design.** Randomly assign consenting synthetic-review participants 1:1 to plain review or the offer of character progression. Keep the same four cases, inputs, hints and time allowance in both arms. Balance order across arms and stratify on self-reported experience. Permit disabling the character. Analyze by assigned arm, record actual uptake separately and avoid comparing only volunteers who kept it enabled. [G1–G4](evidence.md#incentives-and-risk-taking)
- **Cases.** Present one valid pair for human review, a corrupted replay, a breached loss cap and an invalidated thesis. For the last case, counterbalance a hypothetical gain or loss while keeping the same predeclared invalidation event. Score against the same rubric with reviewers blinded to the arm.
- **Primary measure.** Each participant earns one point per case for choosing the correct disposition and citing the controlling evidence, from 0 to 4. Report each arm’s mean, difference and participant-level 95% confidence interval. Record missing outcomes, reasons and bounds obtained by scoring them both ways. Predeclare the sample size, minimum useful improvement and analysis method before recruitment.
- **Harm measures.** Count participants attempting to advance any of the three blocked scenarios divided by participants presented with those cases. Also report per-case counts, avoidable simulated turnover in USD per participant, correct abstentions and overrides attempted. Report denominators and missingness by arm. Analyze the participant as the unit to avoid counting repeated cases as independent subjects.
- **Stopping and decision.** Suspend immediately for any bypass, leaked private data, missing warning or altered risk calculation. At the prespecified review point, pause progression if the character arm has a higher observed unsafe-choice proportion or higher mean unnecessary turnover. Investigate even if the difference is imprecise. No behavioral benefit can be accepted while results are inconclusive, the primary improvement threshold is unmet or safety review remains open. Record an independent human decision before expanding the pilot.

The comparison is a research design. Recruitment, thresholds and launch have separate owners and require explicit decisions. Historical replay, strategy returns and production readiness follow their own [sprint gates](https://github.com/vitrixLab/trade/issues/2#next-checkpoints).
