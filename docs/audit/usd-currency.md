# USD currency audit

16 December 2026 · Local changes based on `aab525b1` · OpenAI Codex, GPT-6

The US workspace uses USD for new monetary amounts. No exchange rate was applied. The equity examples are newly defined synthetic records. Existing customer balances and saved research were outside this local test.

## Findings and controls

| Surface | Previous behavior | Current behavior |
|---|---|---|
| Orders, positions and transactions | Three read endpoints served peso samples. | The [demo position](../../backend/app/api/v1/endpoints/positions.py) holds 100 DEMO shares at USD 100.00 average cost and USD 15,000.00 cash. Reads fail with 503 if a selected row lacks USD currency. |
| Signals and proposed plans | Baseline costs used the Philippine equity schedule. Direct HOLD and short histories could skip identifier validation. | [Both strategies](../../backend/app/strategies/baseline.py) validate before computing. The signal API and direct calls accept `INSTR-US-DEMO-001` and similarly formatted US identifiers. `SYN` and `EXAMPLE` are synthetic controls. Identifiers alone do not verify a listing or the source unit. |
| API inputs and storage | Requests could silently ignore a supplied currency. Historical signals lacked explicit units. | New signal and transaction-plan requests default to USD when omitted. Conflicting currencies and unsupported request fields return 422 before persistence. Send `"currency": "USD"` explicitly. New signal, plan and cost records carry the unit. Legacy signal reads preserve missing currency as null. |
| Portfolio and market contracts | Currency accepted arbitrary three-letter codes and some records could omit it. | [JSON schemas](../../schemas) and [OpenAPI](../../api/openapi.yaml) constrain quote, order, transaction, position and portfolio base currency to USD. |
| UI and feeds | The dashboard linked to a peso fixture. A local collection snapshot could display foreign amounts as dollars. | The dashboard and order review now use USD samples. The [collector](../../backend/app/market_data.py) and [frontend](../../frontend/lib/usd-collection.ts) check the declared unit and pair. EUR/USD means dollars per euro. Percentages, index points, share counts and contract counts remain in their own units. |
| Research and billing | Specialist examples used peso-denominated turnover and losses. | The [pilot](../research/ai-quant-specialists/pilot.md) uses a versioned synthetic USD fixture. The existing workspace quote, gold model, hedge example and futures risk amounts already use USD. A workspace quote does not verify external billing settings. |

## Cost interpretation

The [usd-synthetic-v1 model](../../backend/app/strategies/cost_model.py) rounds the share quote to cents, multiplies by quantity, and rounds each cost component half up. It models 5 basis points of spread and 2 of slippage per side. At USD 100 × 100 shares, that is USD 5.00 + USD 2.00 = USD 7.00. The estimated cost is separate from the illustrative transaction's recorded cash fees.

Broker commissions, exchange charges, tax and minimum commission are excluded from this synthetic schedule. Zero placeholders do not establish actual charges. Use a dated, verified schedule before drawing conclusions about real trading costs. The earlier PHP boundary results belong to their original revision.

## Verification

From `backend`, run `python -B -m unittest discover -s tests -v` with a disposable SQLite database and the pinned worker fixtures. Set `PYTHONPATH=.` there for `python -B tests/check_order_grid.py`. The grid checks both strategies on both sides for 400,000 proposals. [Currency tests](../../backend/tests/test_usd_contract.py) reconcile sample cash flows, validate schemas and reject mixed-currency responses.

From the repository root, run `python -B -m unittest discover -s tests -p test_market_data.py` and `python -B docs/research/ai-quant-specialists/verify_pilot.py`. From `frontend`, run `npm run lint`, `npm run build` and `npx --no-install playwright test e2e/account.spec.ts e2e/workspace.spec.ts` with the local integration backend.

## Release checks still open

- The tracked PythonAnywhere ZIP at source revision `92cf42b` contains the previous equity model and three peso endpoints. Rebuild from the reviewed USD commit using the [deployment instructions](../pythonanywhere/deployment.md). Verify contents and update the pinned checksum in the release process before uploading.
- Inspect stored records and external exports for omitted units, old cost versions and non-USD data before migration. Preserve original amounts and provenance. Exclude unresolved amounts from USD totals. Conversions require a dated rate, source and rounding record.
- Confirm deployed API and frontend versions, billing provider currency and any external broker or data vendor contracts separately. This audit covered repository code, examples and local tests. It did not inspect production accounts or authorize deployment.
