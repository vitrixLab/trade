# PR #24 code review follow-up report

**Repository:** `vitrixLab/trade`
**Branch:** `fix/research-contracts-and-auth-matrix` (PR [#24](https://github.com/vitrixLab/trade/pull/24))
**Reviewed commit:** `e2db8e1` ("Validate the endpoint authorization inventory against FastAPI")
**Review comment:** vitrixLab, "Code review — follow-up required" (COMMENTED)
**Report date:** 8 December 2026

> **Numbering note.** PR #14 upstream is already merged ("SaaS workspace plan: production
> build and foreign-key fixes") and carries no substantive issue comment. The open PR with
> a code review is #24 on the current branch, so this report covers #24. Downstream PR #14
> (`Hopkins-Talent-Group/trade`, "Publish the PythonAnywhere backend ZIP and Google login
> setup guide") is unrelated.

## Executive summary

The review comment raised three items. On the reviewed commit:

| # | Review item | Priority | Status |
| --- | --- | --- | --- |
| 1 | Make development authentication an explicit, fail-closed opt-in | P1 | **Open** |
| 2 | Keep the VWAP field contract distinct from typical price | P2 | **Open** |
| 3 | Make fixture provenance consistent at the record level | P2 | **Partial** |

Nothing regressed, and several things improved since the comment was written (see
"Improvements landed"). My recommendation remains: **hold the merge** until items 1 and 2
are resolved and item 3 has contract tests.

## Findings

### 1. [P1] Development authentication is still not an explicit opt-in

**Current code:** `backend/app/core/security.py`

```python
if settings.ENVIRONMENT == "development" and settings.DEBUG and credentials is None:
    return {"sub": "dev-user", "role": "researcher"}
```

**Assessment:** The bypass is correctly narrowed to development plus debug, and
`backend/tests/test_endpoint_auth_matrix.py::test_debug_research_access_requires_development_mode`
proves the four mode/debug combinations (development/true → 200, development/false → 401,
staging/true → 401, production/false → 401). That test is a real improvement.

The review's core request is still unmet: there is no dedicated `ENABLE_DEV_AUTH` setting
defaulting to false. `ENVIRONMENT` and `DEBUG` are both ordinary configuration values; a
single misconfigured deployment exposes researcher endpoints to anonymous callers. The
current guard also has no test for "development + debug but the opt-in flag is absent",
because no such flag exists.

**Minor inconsistency:** `require_researcher` still accepts the `"dev-user"` role, but the
bypass now returns `role: "researcher"`, so `"dev-user"` is dead allowance.

**Recommendation:**
- Add `ENABLE_DEV_AUTH: bool = False` to `Settings`.
- Require `ENABLE_DEV_AUTH and ENVIRONMENT == "development" and DEBUG` for the bypass, and
  refuse it when `ENVIRONMENT` is staging/production regardless of the flag.
- Remove `"dev-user"` from `require_researcher` or make the bypass return it consistently.
- Add tests for flag false/true in each environment.

### 2. [P2] `MarketData.vwap` still documents typical price as a fallback

**Current code:** `include/trading/strategy/Engine.hpp:26`

```cpp
double vwap{0.0};  // precomputed VWAP (or typical price if not available)
```

**Assessment:** Unchanged. This contradicts the clarified helper at lines 56–59
(`computeTypicalPrice` is explicitly *not* VWAP). The default of `0.0` makes the risk
concrete: `evaluate()` compares `currentPrice` with `data.vwap`, so a missing VWAP is
silently treated as zero and a positive price produces a long signal as if price were
above VWAP. There is no regression test for missing or invalid VWAP
(`tests/TradingFrameworkTests.cpp` only exercises populated values).

**Recommendation:**
- Document `vwap` as true session VWAP only.
- Define and implement explicit behavior for missing/invalid VWAP: reject the input, or
  mark the indicator unavailable and emit no signal.
- Add a regression test with `vwap = 0` / absent data.

### 3. [P2] Fixture provenance is only labelled at the top level

**Current code:** `backend/app/api/v1/endpoints/orders.py`, `positions.py`

Good: the response now has `"illustrative": true`, the docstrings say the fixtures are not
durable or broker-verified, and each record's `source` block has
`provenance_status: "unverified"` and a `license_note` of "Illustrative fixture only; not
broker-verified."

Still misleading: each record's nested `quality` block says:

```json
"freshness": "current",
"confidence": 0.5
```

`freshness: "current"` is exactly the kind of live-observation language the review flagged,
and `confidence: 0.5` implies a measured quality rather than an arbitrary placeholder.
There are also no response-contract tests for either endpoint (the only tests that touch
`/orders` or `/positions` are authorization checks in `test_account.py` and
`test_endpoint_auth_matrix.py`).

**Recommendation:**
- Replace nested values with explicit fixture language (for example
  `freshness: "illustrative"`, `provenance_status: "unverified"`, or drop `confidence`).
- Add response-contract tests asserting both the top-level `illustrative` flag and the
  nested provenance/freshness values for `/orders` and `/positions`.

## Improvements landed since the review comment

- **Authorization inventory corrected and tested.** The previous matrix contained routes
  that did not exist and missed 15 real ones. It now matches `app.openapi()` operation for
  operation (24 operations plus the hidden local test-admin login), and
  `test_endpoint_auth_matrix.py` fails on drift and checks the researcher requirement
  across all eight bearer endpoints. This closes the earlier accuracy finding.
- **AI task contracts covered.** `backend/tests/test_ai_tasks.py` now asserts the
  `not_implemented` / null-output responses.
- **Typical-price helper renamed** with accurate documentation.

## Independent verification

Run on the reviewed commit with the production `.env` moved aside and temporary SQLite
(the repository's documented command):

| Suite | Result |
| --- | --- |
| Backend `unittest discover -s tests` | 58 ran: **57 passed**, 1 pre-existing import error (`test_gold_paper`: `usgold` deps absent here; with them the PR's 64 total is consistent) |
| `test_endpoint_auth_matrix` + `test_ai_tasks` | **4 passed** |
| `trading_framework_tests` | **41/41 passed** |
| `manifest_foundation_tests` | **13/13 passed** |
| C++ total | **54 passed**, matching the PR description |

## Recommended actions before merge

1. P1: add `ENABLE_DEV_AUTH` (default false), tighten the bypass, remove the dead
   `dev-user` allowance, and test the flag across environments.
2. P2: correct the `MarketData.vwap` contract, handle missing VWAP explicitly, add a
   regression test.
3. P2: replace nested `freshness`/`confidence` placeholder values and add response-contract
   tests for `/orders` and `/positions`.
