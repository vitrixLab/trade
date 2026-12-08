# Issue #25 remediation progress report

**Repository:** `vitrixLab/trade`
**Branch:** `fix/research-contracts-and-auth-matrix` (PR [#24](https://github.com/vitrixLab/trade/pull/24))
**Commit:** `991bfb7 fix(backend): add sanitized JWKS diagnostics and Google-auth tests for issue 25`
**Report date:** 8 December 2026
**Authoritative plan:** `docs/google/issue-25-remediation-plan.md`
**Tracking:** upstream issue #25 · downstream issue #18

## Summary of work this session

Followed the remediation handoff: read the plan and supporting review, executed Phase 0, and — because PythonAnywhere worker access is unavailable in this environment — performed only the code-side work the evidence supports (Phase 3 diagnostics and tests). No production changes were made; no secrets were logged or committed; backend, GIS lifecycle, and COOP concerns were kept separate.

## Phase 0 — repository and deployment ownership (complete)

| Item | Finding |
|---|---|
| Owning repository | `vitrixLab/trade` (this checkout) — the failing endpoint lives here |
| Branch / commit | `fix/research-contracts-and-auth-matrix` at `9724213` (local work rebased onto `c783c63`, pushed as `991bfb7`) |
| Failing endpoint | `POST /api/v1/auth/google` → `verify_google` / `google_login` in `backend/app/api/v1/endpoints/account.py` |
| Deployment target | PythonAnywhere single-worker uvicorn via `backend/pa_site.py` (`uvicorn.run("app.main:app", uds=DOMAIN_SOCKET)`), settings from `~/trade-data/.env`, `ENVIRONMENT=production` |
| Responsible runtime | The PythonAnywhere web worker (not the local CLI) |

Exit condition met: the codebase and deployment owning the failing endpoint are identified. No speculative changes were made elsewhere.

## Code-side changes implemented

### `backend/app/api/v1/endpoints/account.py`

Added narrowly scoped, sanitized, request-correlated diagnostics (`logging.getLogger(__name__)`, static message `google.auth.verify`) around each verification stage:

- `jwks` — `not-configured` (missing `GOOGLE_CLIENT_ID` → 503), `connection-failure` (`PyJWKClientConnectionError` → 503)
- `jwt-decode` — `rejected` (signature/claim errors → 401)
- `claims` — `rejected` (application claim policy → 401)
- `challenge` — `missing-cookie` / `not-consumed` (→ 401)
- `session` — `created` (after successful session creation)

Logged fields only: correlation ID, stage, outcome, `duration_ms`, a whitelisted reason code, proxy-variable presence, custom-CA presence. Never tokens, nonces, cookies, secrets, or raw exception text. Client-facing messages remain generic ("Google verification is temporarily unavailable.").

The JWKS failure reason-code mapper translates the exception chain into: errno name (`ECONNREFUSED`, `ETIMEDOUT`, …), `http-<status>`, `timeout`, `ssl-certificate-verify`, `ssl-hostname-mismatch`, `ssl-other`, `url-error`, or `unknown`.

### `backend/tests/test_account.py`

Added 8 deterministic tests (16 total in the file):

- JWKS failure reason codes are whitelisted (`ECONNREFUSED`, `timeout`, `ssl-certificate-verify`, `ssl-hostname-mismatch`, `ssl-other`, `http-502`, `unknown`)
- JWKS connection failure → sanitized 503, log reason `ECONNREFUSED`, no session created, no sensitive values in logs
- Wrong audience / issuer / expiry → 401 with class-name reason codes
- Invalid signature → 401 (`InvalidSignatureError`)
- Missing `nonce` claim → 401 (`MissingRequiredClaimError`)
- Missing / unconsumed challenge cookie → 401 with `challenge` stage logs
- Successful login → `session: created`, no sensitive values in logs

### `docs/google/issue-25-remediation-plan.md`

Added a change-log row (§7) documenting Phase 0 completion, Phase 3 code-side status, revision, environment, sanitized result, and that Phases 1/2 are blocked on PythonAnywhere worker access.

## Verification

Run with `.env` moved aside and temporary SQLite (per the handoff's local-environment caution):

```
cd backend
mv .env .env.saved && trap 'mv .env.saved .env' EXIT
DATABASE_URL=sqlite:////tmp/opencode/ci.sqlite python3 -m pytest tests/test_account.py -q
# 16 passed, 14 subtests passed
DATABASE_URL=sqlite:////tmp/opencode/ci.sqlite python3 -m pytest tests/ -q --ignore=tests/test_gold_paper.py
# 70 passed, 39 subtests passed
```

`test_gold_paper` cannot import without the USGOLD simulator dependencies — the handoff's stated environment limitation, not a regression. `backend/.env` was restored unchanged; nothing in it was committed.

## Phase status

| Phase | Status | Evidence needed to unblock |
|---|---|---|
| Phase 0 — ownership | **Complete** | — |
| Phase 1 — capture PythonAnywhere worker config | **Blocked** | Web-tab facts: app type/Python version, virtualenv + interpreter, WSGI entry point, source dir and deployed revision, reload timestamp, error-log path + the 503 traceback, effective non-secret settings |
| Phase 2 — CLI vs worker comparison | **Blocked** | Worker-side interpreter/PyJWT/cryptography versions, proxy vars, SSL/CA config, DNS/outbound network, JWKS reachability — captured inside the worker, not inferred from CLI |
| Phase 3 — instrument + deterministic tests | **Complete** (code-side; worker verification pending) | Real worker sign-in with request-correlated sanitized logs |
| Phases 4–7 (root-cause fix, GIS/COOP audit, deployment) | **Blocked** | Phase 4 requires the demonstrated worker cause; Phases 5–6 require browser/network evidence (production headers, COOP/COEP, challenge cookie on credential POST); Phase 7 requires deployment approval |

## Definition of done — not yet met

Per the plan, the root cause and production fix remain **unconfirmed** until dedicated Google-auth tests pass in the owning backend and a deployed worker completes a verified browser sign-in with request-correlated, sanitized logs. The next unblocking evidence is the PythonAnywhere worker traceback and configuration (Phase 1), then the CLI/worker comparison (Phase 2).
