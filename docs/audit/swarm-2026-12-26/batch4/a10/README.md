# A10 · Fees, P&L and research

**Draft, 26 December 2026.** Keep [#132](https://github.com/vitrixLab/trade/issues/132) and [#133](https://github.com/vitrixLab/trade/pull/133) line 17 open under **TRADE-132-T007**. The fee grid reconciles, one offline quote cutoff fails and the reference option suite is unavailable on QA. This is one mirrored recovery task. No checklist changes or independent acceptance.

[QA v2](https://github.com/vitrixLab/trade/commit/6308ab21a3982bd859aa91b75ea820c349a5f285) was compared with the tested [#136 documentation head](https://github.com/vitrixLab/trade/commit/a0b0e0d3e04f76ac087cd5fd41772d8051531de0). No differences in backend, tests, examples, frontend or docs/research. The worktree was clean after the run. [cases.csv](cases.csv) links 173 retained observations from 38 source URLs, 52 checked and 121 unchecked, with source lines, captured assignees and wording. The ten evidence cases group related checks. They are not ten canonical tasks. Original aliases and the existing T007 ID are preserved. Blank canonical IDs await coordinator reconciliation under [#135](https://github.com/vitrixLab/trade/issues/135).

## Findings for recovery

**A10-TIME · Future quote accepted by the offline gold simulator.** At 2026-12-04 01:02:00Z, a quote with both timestamps exactly equal to the decision passed. A quote 1 µs later was rejected. A quote **100 ns later passed**, violating the required observation ≤ receipt ≤ decision order. [stamp](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/backend/app/gold_paper.py#L28-L46) calls fromisoformat directly and loses the seventh digit before comparison. [The shared parser](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/backend/app/precise_time.py#L7-L12) rejects nonzero finer precision. [Gold market normalization](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/backend/app/market_data.py#L57-L70) rejected the 100 ns input as expected. Request an explicit precision policy across simulation timestamps. Repeat equality, +100 ns and +1 µs at the signal, expiry and quote boundaries. No live execution inference.

[Replay selection](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/backend/app/market_data.py#L272-L324) passed the separate SQLite probe. With limit 1, a +08:00 observation normalized to 23:59:59.999999Z, a revision at the same event time won at the feature close (101), and a midnight observation won at the decision 1 µs after midnight (102). An earlier close returned no rows and a close after the decision raised ValueError. Retrieval after decision and a backdated publication after capture did not replace 101. These tests exercise synthetic publication rows and an actual captured receipt. They do not prove provider first visibility, operating clock accuracy or a complete walk-forward pipeline.

**A10-FEE · Displayed costs reconcile on the synthetic USD schedule.** The [order grid](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/backend/tests/check_order_grid.py#L8-L29) passed 400,000 proposals covering trend and mean reversion, BUY and SELL, 100 units. [probe.py](probe.py) independently checked 200,000 direct calls on whole USD 1 through 100,000 on both sides. Expected cents per component were `(n * bps + 50) // 100` for whole dollars n. The [default model](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/backend/app/strategies/cost_model.py#L110-L152) charges 5 bps spread and 2 bps slippage. Every component, integer cents, sum, scheduled rate 0.000700, effective total divided by notional rounded to six places, floor flag and version matched. Zero differences, maximum absolute delta zero cents. Rate and version checks across the full grid were direct-model checks. The strategy grid checks side, currency and amounts.

Twelve direct validation checks passed, including 0.0049 rejected, 0.005 → 0.01 and 1.005 → 1.01. The [HTTP and persistence checks](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/backend/tests/test_cost_semantics.py#L337-L414) covered 422 responses with no writes, 1.145 → 1.15, total 0.08, unsupported-family HOLD and reopened SQLite records. [HOLD](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/backend/tests/test_baseline_costs.py#L44-L56) skipped cost calculation. Legacy record adapters were exercised with disposable data. [Direct signal exports](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/backend/tests/test_usd_contract.py#L78-L95) retained USD, version and 70 cents for proposed orders. Broader exports, production rows and consumer uptake remain unverified.

**A10-MODEL · Custom rate validation gap.** The [constructor and arithmetic](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/backend/app/strategies/cost_model.py#L72-L126) accept a synthetic custom spread of −5 bps. On USD 10,000, the helper returned a **−3.00 total** including +2 bps slippage. Proposed acceptance for [#44](https://github.com/vitrixLab/trade/issues/44) is to reject invalid charges or explicitly separate approved rebates. No external caller setting this rate was demonstrated. The default remained positive on this input. Require policy, calibrated schedules, currencies, tier and cap logic, FX vintages, actual fills and export reconciliation before broader acceptance.

**A10-LEGACY · Preserve prior claims separately.** A test-only USD variant used 25, 1, 5, 2 and sell-only 60 bps with a 20.00 commission floor. All 14 direct controls passed. At 7,999 the floor flag was true. At 8,000 it became false, commission remained 20.00 at 8,001 and reached 20.01 at 8,002. BUY totals at 7 and 8,150 were 20.00 and 26.91. These are arithmetic controls. The earlier PHP mismatch counts, CI, exports and historical heads require separate replay. The [current contract](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/backend/app/schemas/ai_research.py#L49-L88) requires USD.

**A10-PNL · Synthetic closeout reconciled.** [Offline replay](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/backend/app/gold_paper.py#L148-L174) on the [fixture](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/examples/usgold-paper.sample.json) returned USD 191, matching 10 × (3520.560 − 3500.960) − 2 − 10 × 0.30. Open inventory returned null. Splitting the exit into 3 and 7 ounces with the last 7 one tick higher returned 191.007, preserving tick precision and one fixed charge. Accounting must specify cash rounding for settlement. The [portfolio example](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/examples/portfolio-snapshot.sample.json#L5-L17) establishes 100 × 100 = USD 10,000 basis only. Unrealized P&L and [illustrative transaction realized P&L](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/backend/app/api/v1/endpoints/transactions.py#L12-L31) are null. Require an immutable event ledger and matched fills, fees, cash, positions and corporate actions.

## Research boundaries

- **A10-HIST.** The [walk-forward instructions](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/docs/HISTORICAL_DATA_AND_WALK_FORWARD.md#L49-L66) name a runner, fixture and test missing from this QA tree. Restore or identify the applicable revision and run adjacent, overlapping, timezone and vintage controls. Historical admission remains on hold for rights, dated inputs, security master, actions, calendars, transformations and independent replay.
- **A10-VOL.** The [QA research tree](https://github.com/vitrixLab/trade/tree/6308ab21a3982bd859aa91b75ea820c349a5f285/docs/research) lacks the [#49](https://github.com/vitrixLab/trade/pull/49) black-scholes-merton suite. No Greek or hedge result is admitted for QA. Supply the applicable reference and calculator revision. Run test_reference.py, verify_reference.py and verify_workspace.py there and compare five Greeks, hedge cash, fees and final shares with matched units.
- **A10-RISK.** [verify_pilot.py](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/docs/research/ai-quant-specialists/verify_pilot.py) reported 195 matched synthetic views and one duplicate credit. GAME06 stayed PAUSE at equal score 3, with unsafe fractions 0.5 versus 0.0. The historical test_access.py suite is missing here. Human limits, runtime enforcement and participant evidence remain open.
- **A10-SIM.** The separate [#85](https://github.com/vitrixLab/trade/pull/85) market simulation and weighting results were not reproduced. Require the applicable revision, seeded scenarios, tail weights, leverage policy, dated holdout and independent risk review.

## Reproduction and handoff

Windows, Python 3.12.5, installed application dependencies, temporary SQLite files, mocked HTTP and synthetic inputs only. Use an isolated environment with the backend dependencies and JSON Schema format validation installed. Run from the pinned QA repository root in PowerShell, with `$audit` pointing to the directory containing this report. Use a fresh temporary directory for the SQLite configuration.

```powershell
$env:PYTHONDONTWRITEBYTECODE = '1'
$env:PYTHONPATH = (Resolve-Path backend).Path
$env:DATABASE_URL = "sqlite:///$env:TEMP/a10-ephemeral.sqlite"
$env:DEBUG = 'true'
python -B "$audit/probe.py" .
python -B backend/tests/check_order_grid.py
foreach ($suite in 'baseline_costs','cost_semantics','usd_contract','gold_paper') {
    python -B -m unittest discover -s backend/tests -p "test_$suite.py"
}
python -B -m unittest discover -s tests -p test_market_data.py
python -B docs/research/ai-quant-specialists/verify_pilot.py
git ls-tree -r --name-only HEAD | Select-String 'walk.forward|black.scholes|test_reference|verify_reference|verify_workspace|test_access'
```

The four backend suites passed 5, 14, 4 and 7 tests. The mocked market suite passed 4, for **34/34**. Read the probe's printed rejection flags and negative spread result directly. Its successful exit means the arithmetic and positive controls passed. The two observed gaps are printed for comparison after fixes. Initial dependency access and missing default PostgreSQL driver were resolved by using installed packages with access permission and an isolated SQLite URL. No deployment, provider request, broker connection or historical database inspection.

OpenAI Codex GPT-6 recorded these observations. Source assignees are captured metadata. Accountable product, engineering, data, risk and accounting owners, backup and independent reviewer remain unconfirmed. Proposed review on 27 December 2026 under #135 with A16 reproducing the failures and A17 checking the claims. Route confirmed recovery gaps through #132 and #133. Keep [#2](https://github.com/vitrixLab/trade/issues/2), [#44](https://github.com/vitrixLab/trade/issues/44) and [#61](https://github.com/vitrixLab/trade/issues/61) as domain follow-ups.

```json
{
  "schema_version": "1.2.2",
  "namespace": "vitrixLab/trade",
  "id": "QA-TRACE-A10-20261226",
  "title": "Financial calculations and research audit",
  "description": "Draft isolated arithmetic, cutoff and research evidence for TRADE-132-T007.",
  "type": "report",
  "lifecycle_status": "DRAFT",
  "claim_status": "UNVERIFIED",
  "source": {
    "reference": "https://github.com/vitrixLab/trade/issues/135",
    "authority": "ORIGINATING",
    "persistence_class": "P3",
    "revision": "a0b0e0d3e04f76ac087cd5fd41772d8051531de0"
  },
  "revision": "6308ab21a3982bd859aa91b75ea820c349a5f285",
  "relationships": [{"type":"derives_from","target_id":"QA-TRACE-SWARM-20261226"}],
  "conformance_level": "L1",
  "updated_at": "2026-12-26T06:10:07Z"
}
```
