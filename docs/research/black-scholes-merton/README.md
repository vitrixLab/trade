# Black–Scholes–Merton research record

**12 December 2026 · Research only · Week 4 reference material**

[Issue #1](https://github.com/vitrixLab/trade/issues/1) originally recorded eight findings from the [full research synthesis](../../QUANT_TRADING_FULL_SWING_RESEARCH.md). This companion connects those records to reproducible examples and the [four-week sprint](https://github.com/vitrixLab/trade/issues/2). Keep the original finding IDs when recording a test, correction or review.

Under continuous trading, frictionless funding, a diffusion with known constant volatility and the other stated assumptions, a replicating hedge fixes the option’s relative value. The expected stock return drops out of the pricing equation. A European price and its sensitivities are conditional model outputs. A trading thesis needs separate evidence about future volatility, execution costs and risks. [Black & Scholes (1973)](https://doi.org/10.1086/260062) · [Merton (1973)](https://doi.org/10.2307/3003143)

## Literature and standards index

See the [literature, arXiv, ISO, IVSC, IFRS, DOI and ISBN index](literature-standards-index.md) for source classifications, verified identifiers, valuation conventions and the proposed empirical-validation programme. Preprints are explicitly distinguished from peer-reviewed research; the current synthetic fixtures are not market evidence.

## Eight findings and how to check them

The log labels below preserve the November review, including its historical `ANALYSIS` label for 006. For a structured submission, use the current [evidence vocabulary](../../AI_QUANT_STRATEGY.md) and preserve the original ID. The [sample correction in #35](https://github.com/vitrixLab/trade/pull/35) tracks compatibility separately.

| Log entry | Evidence and limits | Consequence for review |
| --- | --- | --- |
| [FIND-20261120-001](../../RESEARCH_FINDINGS_LOG.md#find-20261120-001) · FACT | Replication gives a no-arbitrage PDE under the model assumptions. The closed form also depends on payoff and exercise style. [Black & Scholes](https://doi.org/10.1086/260062) · [Merton](https://doi.org/10.2307/3003143) | Check European parity, the PDE residual and finite-difference Greeks for every interior row. |
| [FIND-20261120-002](../../RESEARCH_FINDINGS_LOG.md#find-20261120-002) · FACT | Heavy tails recur across empirical return series. Tail estimates vary by sampling interval and market. [Cont (2001)](https://doi.org/10.1080/713665670) | Report tail exposures and outliers alongside a diffusion benchmark. |
| [FIND-20261120-003](../../RESEARCH_FINDINGS_LOG.md#find-20261120-003) · FACT | Return magnitudes show persistent dependence. Conditional variance models can describe that dependence. [Cont](https://doi.org/10.1080/713665670) · [Bollerslev (1986)](https://doi.org/10.1016/0304-4076%2886%2990063-1) | Compare rolling and constant volatility on held-out dates with a frozen estimation window. |
| [FIND-20261120-004](../../RESEARCH_FINDINGS_LOG.md#find-20261120-004) · FACT | Discontinuous moves leave jump exposure in the continuous-diffusion hedge. [Merton (1976)](https://doi.org/10.1016/0304-405X%2876%2990022-2) | Add a gap scenario and retain hedge errors and costs in the cash ledger. |
| [FIND-20261120-005](../../RESEARCH_FINDINGS_LOG.md#find-20261120-005) · FACT | Index option prices after the 1987 crash implied more downside tail mass than the lognormal benchmark. The recovered distribution is risk-neutral and sample-specific. [Jackwerth & Rubinstein (1996)](https://doi.org/10.1111/j.1540-6261.1996.tb05219.x) | Inspect strike and expiry variation, quote quality and pricing residuals on a dated chain. |
| [FIND-20261120-006](../../RESEARCH_FINDINGS_LOG.md#find-20261120-006) · ANALYSIS | The hedged pricing equation eliminates physical drift. Theoretical confidence is conditional on replication assumptions. [Shreve, *Stochastic Calculus for Finance II*, ISBN 9780387401010](https://link.springer.com/book/9780387401010) | Require separate support for any directional or expected-return claim. |
| [FIND-20261120-007](../../RESEARCH_FINDINGS_LOG.md#find-20261120-007) · HYPOTHESIS / UNKNOWN | Cornell reconstructs Medallion performance from reported results. Proprietary inputs, fills and capacity remain unavailable for an independent replication here. [Cornell (2020)](https://doi.org/10.3905/jpm.2020.1.128) | Keep the case outside performance targets. Distinguish compounded growth from the arithmetic average of yearly returns. |
| [FIND-20261120-008](../../RESEARCH_FINDINGS_LOG.md#find-20261120-008) · FACT | The LTCM case documents leverage and funding exposure. Attributing the collapse to one formula would require additional causal evidence. [Edwards (1999)](https://doi.org/10.1257/jep.13.2.189) | Require margin, concentration, liquidity and joint-shock checks before interpreting a model price. |

## Reproduction and open work

1. **Agent 1** hands off the [numerical conventions](numerical-checks.md), [five synthetic reference rows](european-reference.csv) and [three-event cash ledger](hedge-ledger.csv) with the exact document revision. Keep calculations at full precision through the last step.
2. **Agent 2** independently checks source-to-finding links, parity, expiry, volatility inversion, invalid inputs and the evidence-to-review path. Report the largest residual, case ID, method and tolerance.
3. **Agent 3** independently checks Greek units and finite differences, financing, share changes, fees, closeout and the difference between a variance comparison and cash P&L. Record any disagreement against the exact row.
4. **Data owner** supplies a licensed, timestamped chain, underlying, settlement rules, rates, carry, multipliers, spreads and trading calendar. Record the quote source, observation and first-visible timestamps, adjustment policy, coverage and hashes. The dated surface, historical hedge replay and independent results remain open.

The CSVs are authored model examples. They test a future implementation against explicit inputs and cash flows. Record source revisions, configuration, hashes, reviewer and outputs in the [sprint handoff](https://github.com/vitrixLab/trade/issues/42). Track numerical documentation acceptance under #1 and historical evaluation under #2.

## Human review

The [VOL01–02 test](verify_workspace.py) replays a synthetic submission using the existing FastAPI routes and a disposable database. Inspect the [recorded response and audit checks](workspace-trace.json) alongside the [commands and input hashes](../ai-quant-specialists/agent1-handoff.md). The reviewer is a simulated identity. A real research decision still requires a human.

For a synthetic plan, an active owner or analyst records a dated evidence edition with the scenario label, document SHA, quote provenance, assumptions, price, Greeks and residuals. Store the CSV hashes and reviewer-accessible locations in the run record. The existing evidence endpoint stores metadata. Reference the exact workspace evidence editions when submitting the plan. A distinct active reviewer records the decision and reason. Preserve the submission and decision retry keys and audit history. [Request and authorization map](../../database/request-flows.md)

| Step | Workspace API under `/api/v1` |
| --- | --- |
| Record evidence | `POST /workspaces/{workspace_id}/evidence` |
| Submit for review | `POST /workspaces/{workspace_id}/plans` |
| Decide with a reason | `POST /workspaces/{workspace_id}/plans/{plan_id}/decisions` |

The legacy `POST /api/v1/transaction-plans` writer uses bearer authorization and lacks a workspace ownership key. Use the workspace sequence for the [specialist review design](../ai-quant-specialists/architecture.md). A recorded research decision ends this workflow.
