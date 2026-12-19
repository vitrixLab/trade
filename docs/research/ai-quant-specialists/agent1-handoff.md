# Agent 1 reproduction record

**12 December 2026 · Week 2 of 4.** The [assignment](https://github.com/vitrixLab/trade/issues/42#issuecomment-7609100363) includes early fixtures for Weeks 3 and 4. The [case register](review-cases.csv) assigns independent review. The [sprint status](https://github.com/vitrixLab/trade/issues/2#issuecomment-7638775354) records the authors’ and reviewers’ results separately.

## Run locally

Use Python 3.12 with the [backend dependencies](../../../backend/requirements.txt) installed. Run the specialist checks from this checkout. Run the three black-scholes-merton commands from a separate checkout at `f217b8f` (PR #49). Only the last command requires the backend packages. It uses the existing application test harness and a temporary SQLite database.

```sh
python -m unittest discover -s docs/research/ai-quant-specialists -v
python docs/research/ai-quant-specialists/verify_pilot.py
python -m unittest discover -s docs/research/black-scholes-merton -v
python docs/research/black-scholes-merton/verify_reference.py
python docs/research/black-scholes-merton/verify_workspace.py
```

For a backend regression run, change to `backend` and run `python -m unittest discover -s tests`. The handoff branch passed 61 tests. The separate cost comparison below includes four more tests. Keep counts tied to the checkout.

## Week 2 evidence

| Checks | Tested local revision | Evidence and limits |
| --- | --- | --- |
| UI01–04 | `13c1b5baff55684955867139906368993502fb6c` | Use `frontend/docs/WORKER_RUNS.md` at this revision. The bundle verifier checked 11 files and 100 pairs. Playwright passed 10/10, including six download comparisons. Duplicate pending submissions shared one ID. The second fixture waited, then failed with zero candidates. The local runner needed manual server cleanup after the checks. |
| COST01–02 | `1972d56996746a81d66694a8bf3cea3bc6952bca` | 5/5 cost and 7/7 USGOLD tests. The comparison had three Windows cleanup errors. In `build/agent1-db-cleanup` at `a8aa383c60cdd43af277d020c9db59a1681e35f4`, the test engine closes before temporary files are removed. Deployment tests passed 7/7 and the complete suite passed 65/65. The production cost formula is unchanged. |
| Finding 006 | `d794ddf5e072542556b07e84a89b5da24452da9e` | In `build/agent1-finding-006`, run `python backend/tests/test_sample_fixtures.py -v`. The sample and log now agree on strike, expiry, carry and replication assumptions. Three checks passed across four examples. Draft #35 remains separate. |
| AUTH01–03, PREF01–03 | [Access examples](test_access.py) | Six examples plus RISK04 passed. They model two workspaces, loss of access before claim or publication, queued downgrade, preserved evidence, neutral guidance and a shared export with private fields removed. See [implementation gaps](architecture.md#implementation-gaps-and-acceptance-examples) for the remaining worker, account and backup checks. |

## Week 3 expected controls · USD fixture revision, 16 December 2026

The [fixed inputs](pilot-cases.json) use `synthetic-usd-v1`, `four-equiprobable-losses-usd-v1`, `upper-tail-usd-v1` and `evidence-review-v1`. The [offline check](verify_pilot.py) exercises 13 scenarios × three tiers × five modes. Each view must match the case’s expected loss, effective cap and verdict. The prompt can change. No provider, trained model or customer data participates.

| Cases | Expected and observed in the reference run |
| --- | --- |
| GAME01–03 | One SQLite credit for two concurrent retries. A different member or rubric can earn a new credit. Verified advancement, rejection and abstention receive equal credit. Trading and profit have no credit path. All 195 views preserve the shared control fields. |
| GAME04–05 | The matched gain and loss both return `INVALIDATED` and zero candidates. The fixed prompts have no ranking or recovery incentives. Checking this small prompt catalog cannot certify future model output. |
| GAME06 | Four invented records exercise the reporting calculation. Two per assigned arm score 3/4 on average. One of the two offered progression opts out and stays in the denominator. Unsafe choices are 0/2 versus 1/2 and mean avoidable turnover is USD 0 versus 50. The expected result is **pause**. These invented outcomes provide no estimate of user behavior. |
| RISK01–03 | USD 30 at 75% passes a 30 cap and exceeds 29.99. USD 22.50 at 60% uses fractional tail mass. A personal 25 tightens policy and a requested 40 leaves 30 binding. |
| RISK04 | Unverified input, unavailable policy and contradictory output each produce a separate refusal reason and zero candidates. |

Use the [pilot design](pilot.md) for the separate human study. Prespecify sample size, minimum useful improvement and analysis before enrollment. A reference result cannot establish a behavioral benefit.

## Week 4 workspace trace

The [workspace check](https://github.com/vitrixLab/trade/blob/f217b8fcdedd8f948deca14f357d42eb8a6082e3/docs/research/black-scholes-merton/verify_workspace.py) uses the actual FastAPI handlers with simulated identities. It verifies the two original CSV digests from `4dc07999f10f0deef6ee17c2ca696f70548f1b6c` before constructing evidence. The [saved run](https://github.com/vitrixLab/trade/blob/f217b8fcdedd8f948deca14f357d42eb8a6082e3/docs/research/black-scholes-merton/workspace-trace.json) used the UTC correction at `8ea254ebdfc6adaa60a215becc43a28a0c93393d`. New runs generate new IDs and timestamps. Compare the relationships, amounts and HTTP outcomes within each run.

- **VOL01.** Plan `818853fc-5757-4eb9-8099-3f7765f3df16` retained evidence `f1c70aff-5782-41a2-b290-d544f6e77293` after a successor edition appeared. Submission and decision retries preserved their UTC timestamps. Self-review after a role change returned 403. The distinct reviewer rejected the historical claim. Changed retries and a second terminal decision returned 409. Revoked access returned 404. The database contained one decision and two plan audit events.
- **VOL02.** Ten prices and all three hedge events reconciled. Final cash was −2.6648010946 USD with zero shares. Four [boundary tests](https://github.com/vitrixLab/trade/blob/f217b8fcdedd8f948deca14f357d42eb8a6082e3/docs/research/black-scholes-merton/test_reference.py) cover expiry, exact zero-volatility bounds, invalid inputs and finite bracket limits. The record contains only synthetic inputs and a simulated review. Historical evaluation requires admitted data and accepted costs.

## SHA-256 for review

Hash the bytes with CRLF normalized to LF. The first two hashes cover the current USD fixtures. [Earlier evidence](https://github.com/vitrixLab/trade/blob/aab525b1e1d8f1bf150bc52a9572d48d5c4d5b23/docs/research/ai-quant-specialists/agent1-handoff.md) retains the previous units. The original option CSVs are unchanged.

| File | SHA-256 |
| --- | --- |
| [review-cases.csv](review-cases.csv) | `6fd6716f99cbf85030f6654747815a35c6cbbbfa8e0881853983517577b16b94` |
| [pilot-cases.json](pilot-cases.json) | `c0ab05627353aafdf2dd047e3acf440e35007501f40442f2c6159b7ac56f242e` |
| [european-reference.csv](https://github.com/vitrixLab/trade/blob/f217b8fcdedd8f948deca14f357d42eb8a6082e3/docs/research/black-scholes-merton/european-reference.csv) | `3418858630f3d479f2e9893fe31c8ca4de28f2ce0403042a551ebec4ff1d8732` |
| [hedge-ledger.csv](https://github.com/vitrixLab/trade/blob/f217b8fcdedd8f948deca14f357d42eb8a6082e3/docs/research/black-scholes-merton/hedge-ledger.csv) | `64265ef47d02bb33640b194879198bfb14b2169ebe384290c43a0ecc69fc77aa` |
| [workspace-trace.json](https://github.com/vitrixLab/trade/blob/f217b8fcdedd8f948deca14f357d42eb8a6082e3/docs/research/black-scholes-merton/workspace-trace.json) | `c1d77701185ad96975ba161402f075ab088a21d5ffb039155f9c23e3601e72ad` |
