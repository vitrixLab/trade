# Full review: PR #24 and issue #25

**Repository:** `vitrixLab/trade`
**Branch reviewed:** `fix/research-contracts-and-auth-matrix`
**Reviewed commit:** `5bc6da5 docs(reports): add issue 25 remediation progress report`
**Review date:** 8 December 2026
**Scope:** Code-level review of PR #24 outstanding findings and issue #25 remediation work on the current branch.

---

## 1. PR #24 — outstanding findings re-reviewed

The PR #24 follow-up report (`docs/reports/2026-12-08-pr24-review-followup.md`) raised three items. Re-checking each against the current branch:

| # | Review item | Priority | Status on `5bc6da5` | Notes |
|---|---|---|---|---|
| 1 | Development authentication explicit opt-in | P1 | **Partially resolved** | `ENABLE_DEV_AUTH` added to `Settings` with fail-closed validation (config.py:18, 52-53), and `get_current_user` now requires the flag + development + DEBUG + loopback + no credentials (security.py:59-62). However, `require_researcher` still accepts the `dev-user` role (security.py:87), and the synthetic user is still named `dev-user` (security.py:62). The unused `dev-user` allowance was not removed as the review recommended. |
| 2 | VWAP field contract distinct from typical price; reject invalid values | P2 | **Unchanged** | C++ engine code (`include/trading/strategy/Engine.hpp`, `src/trading/strategy/Engine.cpp`) was not touched in this session. The runtime rejection of non-finite/non-positive VWAP already exists per the earlier report; header comment and regression tests remain outstanding. |
| 3 | Fixture provenance consistent at record level | P2 | **Unchanged** | Order/position response bodies (`backend/app/api/v1/endpoints/orders.py`, `positions.py`) were not touched. Nested `freshness: current` / `confidence: 0.5` on illustrative fixtures and missing response-contract tests remain. |

**PR #24 merge recommendation (unchanged):** hold for items 1 and 3. Item 2's runtime guard is present but its header comment and coverage need correction. None of these three items were addressed by the issue #25 remediation commits on this branch, which is correct — they are separate work items per the PR #24 report.

---

## 2. Issue #25 — remediation work reviewed

### 2.1 Phase 0 — ownership (complete, verified)

| Item | Finding |
|---|---|
| Owning repository | `vitrixLab/trade` — this checkout contains the affected frontend/backend |
| Branch / commit | `fix/research-contracts-and-auth-matrix` at `9724213` base; work pushed as `5bc6da5` |
| Failing endpoint | `POST /api/v1/auth/google` → `verify_google` / `google_login` in `backend/app/api/v1/endpoints/account.py` |
| Deployment target | PythonAnywhere single-worker uvicorn via `backend/pa_site.py` (`uvicorn.run("app.main:app", uds=DOMAIN_SOCKET)`), settings from `~/trade-data/.env`, `ENVIRONMENT=production` |
| Responsible runtime | PythonAnywhere web worker (not the local CLI) |

Exit condition met: codebase and deployment owning the failing endpoint identified. No speculative changes made elsewhere.

### 2.2 Code-side changes (Phase 3, implemented without worker access)

**`backend/app/api/v1/endpoints/account.py`**

Added narrowly scoped, sanitized, request-correlated diagnostics:

- `_correlation_id()`, `_elapsed_ms()`, `_proxy_variables_present()`, `_custom_certificate_authority_present()` — safe helpers
- `_jwks_failure_reason_code(exc)` — walks the exception chain (`__cause__`) and returns a whitelisted code: errno name (`ECONNREFUSED`, `ETIMEDOUT`, …), `http-<status>`, `timeout`, `ssl-certificate-verify`, `ssl-hostname-mismatch`, `ssl-other`, `url-error`, or `unknown`. Raw exception text is never returned.
- `_log_auth_event(...)` — emits `logger.info("google.auth.verify", extra={...})` with only: correlation_id, stage, outcome, duration_ms, proxy_present, custom_ca_present, reason. No tokens, nonces, cookies, secrets, or raw exception text.
- `verify_google` — instrumented in three stages: `jwks` (not-configured → 503; connection-failure → 503 with reason code), `jwt-decode` (rejected → 401 with exception class name), `claims` (rejected → 401). Client-facing messages unchanged and generic.
- `google_login` — instruments `challenge` (missing-cookie / not-consumed → 401) and `session` (created).

**`backend/tests/test_account.py`**

Added 8 deterministic tests (16 total in file):

- `test_jwks_failure_reason_codes_are_whitelisted` — errno, timeout, ssl-certificate-verify, ssl-hostname-mismatch, ssl-other, http-502, unknown
- `test_jwks_connection_failure_returns_503_with_sanitized_log` — 503, reason `ECONNREFUSED`, no session, no sensitive values
- `test_rejected_google_credentials_return_401_with_sanitized_logs` — wrong audience/issuer/expiry → 401 with class-name reason codes
- `test_invalid_google_signature_returns_401_with_sanitized_log` → 401 (`InvalidSignatureError`)
- `test_missing_nonce_claim_returns_401_with_sanitized_log` → 401 (`MissingRequiredClaimError`)
- `test_missing_challenge_cookie_returns_401_with_sanitized_log` → 401 (`challenge: missing-cookie`)
- `test_unconsumed_challenge_returns_401_with_sanitized_log` → 401 (`challenge: not-consumed`)
- `test_successful_google_login_emits_created_session_without_secrets` → 200, `session: created`, no secrets

**`docs/google/issue-25-remediation-plan.md`**

Added change-log row (§7) with timestamp, environment, revision, operation, sanitized result, and phase status.

### 2.3 Verification results

```
cd backend
mv .env .env.saved && DATABASE_URL=sqlite:////tmp/opencode/ci.sqlite python3 -m pytest tests/test_account.py -q
# 16 passed, 14 subtests passed
DATABASE_URL=sqlite:////tmp/opencode/ci.sqlite python3 -m pytest tests/ -q --ignore=tests/test_gold_paper.py
# 70 passed, 39 subtests passed
```

`.env` was restored unchanged after testing; nothing in it was committed. `test_gold_paper` cannot import without USGOLD simulator dependencies — the handoff's stated environment limitation, not a regression.

### 2.4 Phase status

| Phase | Status | Evidence needed to unblock |
|---|---|---|
| Phase 0 — ownership | **Complete** | — |
| Phase 1 — capture PythonAnywhere worker config | **Blocked** | Web-tab facts: app type/Python version, virtualenv + interpreter, WSGI entry point, source dir + deployed revision, reload timestamp, error-log path + 503 traceback, effective non-secret settings |
| Phase 2 — CLI vs worker comparison | **Blocked** | Worker-side interpreter/PyJWT/cryptography versions, proxy vars, SSL/CA config, DNS/outbound network, JWKS reachability — captured inside the worker |
| Phase 3 — instrument + deterministic tests | **Complete** (code-side; worker verification pending) | Real worker sign-in with request-correlated sanitized logs |
| Phases 4–7 (root-cause fix, GIS/COOP audit, deployment) | **Blocked** | Phase 4 requires demonstrated worker cause; Phases 5–6 require browser/network evidence; Phase 7 requires deployment approval |

**Definition of done — not yet met.** Root cause and production fix remain unconfirmed until a deployed worker completes a verified browser sign-in with request-correlated, sanitized logs.

---

## 3. Code quality observations on the issue #25 changes

### Strengths
- Diagnostics are narrowly scoped and sanitized: only whitelisted fields logged, no secrets/tokens/nonces/cookies.
- Reason-code mapper handles the full PyJWT exception chain (`PyJWKClientConnectionError` ← `URLError` ← OSError/ssl.SSLError/HTTPError) and falls back to `unknown`.
- Client-facing 503/401 messages remain generic; `from None` prevents exception chaining from leaking details.
- Tests assert both response codes and sanitized log content (correlation id, stage, outcome, reason, duration_ms, absence of sensitive values).
- All 70 backend tests pass with no regressions.

### Minor style note
In `tests/test_account.py`, the `_make_connection_error` helper function (lines 33-44) is placed between the `app.api.v1.endpoints.account` import block and the `app.db.accounts` / `app.db.session` / `app.main` import block (lines 45-47). This is valid Python but unconventional — imports are normally grouped at the top of the file. Functionally harmless; worth tidying if the file is touched again.

### No safety violations
- No `.env` changes committed.
- No secrets, tokens, nonces, cookies, or raw exception text in logs, tests, or documentation.
- No production configuration, database, package, or worker changes.
- Backend, GIS lifecycle, and COOP concerns kept separate.

---

## 4. Recommended next steps

1. **Unblock Phases 1/2:** Obtain PythonAnywhere Web-tab access and capture worker configuration + the 503 traceback.
2. **Phase 4:** Once the worker cause is demonstrated, implement the minimal fix (virtualenv/startup/CA/proxy/network or code-path) and verify with the existing diagnostics.
3. **Phases 5-6:** Audit GIS initialization lifecycle (`frontend/app/account/google-sign-in.tsx`, `account-panel.tsx`) and capture production COOP/COEP headers.
4. **Phase 7:** Add deployment/rollback steps, then deploy to staging and verify the full browser flow.
5. **PR #24 items:** Address items 1 (remove `dev-user` from `require_researcher`) and 3 (fixture provenance) separately before considering the PR #24 merge.
