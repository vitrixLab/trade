# PR #24 code review follow-up report

**Repository:** `vitrixLab/trade`
**Branch:** `fix/research-contracts-and-auth-matrix` (PR [#24](https://github.com/vitrixLab/trade/pull/24))
**Reviewed head:** `f9a543a` (`docs(reports): add PR 24 review follow-up report`)
**Review:** COMMENTED review by `vitrixLab`
**Report date:** 8 December 2026

> **Numbering note.** PR #14 upstream is already merged ("SaaS workspace plan: production
> build and foreign-key fixes") and carries no substantive issue comment. The open PR with
> a code review is #24 on the current branch, so this report covers #24. Downstream PR #14
> (`Hopkins-Talent-Group/trade`, "Publish the PythonAnywhere backend ZIP and Google login
> setup guide") is unrelated.

## Follow-up on 8 December 2026

Commits `8bd2ccc` and `3aeea03` addressed the three findings below. Local research access now requires explicit opt-in, order and position fixtures report unknown freshness and omit confidence, and C++ tests cover invalid VWAP inputs before any AI call. Existing signed tokens retain the legacy `dev-user` role. The subsequent test correction exercises the local and remote client addresses with HTTPX's ASGI transport on the pinned CI stack. Google challenge and signing-key regressions are covered locally. Issue #25 still requires verification on the deployed worker. [Implementation comment](https://github.com/vitrixLab/trade/pull/24#issuecomment-7496718268)

After the test correction, all 69 backend tests passed on the CI dependencies with SQLite, and all 56 C++ tests passed locally.

## Findings at the reviewed revision

The review raised three items. This report distinguishes documentation defects from runtime
behavior after inspecting the current PR head.

| # | Review item | Priority | Current status |
| --- | --- | --- | --- |
| 1 | Make development authentication an explicit, fail-closed opt-in | P1 | **Open** |
| 2 | Keep the VWAP field contract distinct from typical price and reject invalid values | P2 | **Partial** |
| 3 | Make fixture provenance consistent at the record level | P2 | **Open** |

**Merge recommendation:** hold for items 1 and 3. Item 2's invalid-value runtime guard is
already present, but its header comment and regression coverage need correction.

## Findings

### 1. [P1] Development authentication is not an explicit opt-in

**Code:** `backend/app/core/security.py`; settings: `backend/app/core/config.py`.

The current bypass grants a synthetic researcher when `ENVIRONMENT=development`,
`DEBUG=true`, and no bearer credential is supplied. The four existing tests cover
development/debug combinations and staging/production modes, but there is no dedicated
`ENABLE_DEV_AUTH` setting.

A deployment misconfigured as development with debug enabled can therefore expose
researcher endpoints anonymously. `require_researcher` also still accepts `dev-user`,
although the bypass returns `role: researcher`; that allowance is currently unnecessary.

**Required code change:**
- Add `ENABLE_DEV_AUTH: bool = False`.
- Require the flag together with development mode and debug mode.
- Fail configuration validation if the flag is enabled outside development.
- Remove the unused `dev-user` role allowance.
- Test flag absent/false/true across development, staging, and production.

**Documentation action:** add `docs/SECURITY_AUTHENTICATION.md` describing the actual
behavior, operational mitigation, and acceptance criteria. Documentation does not replace
the required code change.

### 2. [P2] VWAP documentation is inaccurate; invalid-value guard already exists

**Code:** `include/trading/strategy/Engine.hpp` and
`src/trading/strategy/Engine.cpp`.

The header still says:

```cpp
double vwap{0.0};  // precomputed VWAP (or typical price if not available)
```

That comment is incorrect. The typical-price helper was renamed to
`computeTypicalPrice` and correctly documented as distinct from VWAP.

**Correction to the earlier assessment:** the current `Engine::evaluate` validation
already rejects non-finite and non-positive `data.vwap` before comparing current price
with VWAP. Thus a default `vwap=0.0` does **not** produce a long signal in this revision.
The earlier report's claim that zero VWAP silently passes into signal generation was
incorrect.

The remaining gaps are:
- The `MarketData.vwap` field comment still suggests a typical-price fallback.
- The C4 plan still says the engine computes VWAP, which conflicts with the actual design:
  true session VWAP is supplied by market data.
- There is no dedicated regression test for zero, negative, NaN, or infinite VWAP.

**Documentation action:** update `docs/plan/c4-strategy-engine.md` with the true session
VWAP producer contract, invalid-input behavior, and test acceptance criteria. The C++
header comment and regression tests remain code changes.

### 3. [P2] Fixture provenance is inconsistent inside records

**Code:** `backend/app/api/v1/endpoints/orders.py` and `positions.py`.

The top-level responses are marked `illustrative: true`, and each record's source block
says `provenance_status: unverified`. However, each nested quality block still contains
`freshness: current` and `confidence: 0.5`. These values imply current observation and a
measured confidence score despite the record being an unverified illustrative fixture.

There are no dedicated response-contract tests asserting the top-level and nested
provenance fields for both endpoints.

**Required code change:**
- Use an explicit fixture freshness value (for example, `illustrative`) or omit freshness.
- Remove confidence unless it is computed by a defined, documented method.
- Add endpoint tests asserting the top-level `illustrative` flag and record-level source
  and quality contract for both `/orders` and `/positions`.

A documentation contract can prevent future ambiguity, but the response payload and tests
must also be changed.

## Documentation review and changes

- Added `docs/SECURITY_AUTHENTICATION.md`: records the current anonymous development
  bypass, warns against exposing it, and specifies fail-closed opt-in acceptance criteria.
- Updated `docs/plan/c4-strategy-engine.md`: removes the inaccurate claim that the engine
  computes VWAP and defines true session VWAP, invalid-data handling, and regression cases.
- Corrected this report so it no longer claims that zero VWAP can currently produce a signal.

## Existing improvements

- The authorization inventory is checked against FastAPI OpenAPI operations.
- Research-role authorization is tested across the bearer-protected endpoints.
- The unfinished AI Celery tasks return `not_implemented` with null output rather than
  fabricated success.
- The typical-price helper is named and documented accurately.
- Order and position responses are labelled illustrative at the top level.

## Independent verification recorded for the reviewed commit

| Suite | Result |
| --- | --- |
| Backend `unittest discover -s tests` | 58 ran: 57 passed, 1 import error in `test_gold_paper` because `usgold` dependencies were absent in that environment |
| `test_endpoint_auth_matrix` + `test_ai_tasks` | 4 passed |
| `trading_framework_tests` | 41/41 passed |
| `manifest_foundation_tests` | 13/13 passed |
| C++ total | 54 passed, matching the PR description |

These are the previously recorded results; the documentation-only commit does not claim
that tests were rerun.

## Actions requested at the reviewed revision

1. **P1 authentication:** implement the explicit opt-in and fail-closed configuration/tests.
2. **P2 VWAP:** correct the C++ header comment and add invalid-VWAP regression tests. The
   runtime rejection already exists.
3. **P2 fixtures:** correct nested freshness/confidence values and add response-contract
   tests for orders and positions.
