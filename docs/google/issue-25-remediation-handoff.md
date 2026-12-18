# Handoff instruction: execute the Google Sign-In 503 remediation plan

**For:** a new OpenCode CLI session in `vitrixLab/trade` (or the downstream `Hopkins-Talent-Group/trade` checkout)
**Authoritative plan:** [`docs/google/issue-25-remediation-plan.md`](issue-25-remediation-plan.md)
**Supporting review:** [`docs/reports/2026-12-08-issue-25-google-signin-503.md`](../reports/2026-12-08-issue-25-google-signin-503.md)
**Tracking:** upstream issue #25 · downstream issue #18

## Your task

Continue the work described in the remediation plan. Start by reading the plan in full, then the
supporting review. Treat the plan as the source of truth for scope and exit conditions; this
instruction only sets how to work and what to deliver in this session.

## Context you can rely on

- Production symptom: `POST /api/v1/auth/google` returns 503 after the challenge succeeds. In the
  verifier, 503 is only produced by a missing `GOOGLE_CLIENT_ID` or `PyJWKClientConnectionError`;
  JWT claim failures map to 401.
- The CLI can fetch Google's JWKS; that does **not** prove the PythonAnywhere web worker can.
- The worker traceback, Web-tab configuration and production response headers are still missing.
- GIS repeated-initialization and COOP warnings are separate frontend concerns until a causal link is
  demonstrated.

## Session findings (8 December 2026, this checkout)

### Phase 0 — ownership (complete)

- Owning repository: `vitrixLab/trade`, branch `fix/research-contracts-and-auth-matrix`, commit
  `9724213` base; work pushed as `a969cd2`. The failing endpoint `POST /api/v1/auth/google` is owned
  by this repository at `backend/app/api/v1/endpoints/account.py` (`verify_google`/`google_login`).
- Deployment target: PythonAnywhere single-worker uvicorn via `backend/pa_site.py`
  (`uvicorn.run("app.main:app", uds=DOMAIN_SOCKET)`), settings from `~/trade-data/.env`,
  `ENVIRONMENT=production`. Responsible runtime is the PythonAnywhere web worker — not the local CLI.
- PythonAnywhere Web-tab access and worker traceback are unavailable in this environment; Phases 1/2
  are blocked until they are available.

### Code-side work implemented (Phase 3, supported without worker access)

**`backend/app/api/v1/endpoints/account.py`**

- Added `_jwks_failure_reason_code(exc)`: maps the PyJWT exception chain to whitelisted reason codes
  (errno name `ECONNREFUSED`/`ETIMEDOUT`/…; `http-<status>`; `timeout`; `ssl-certificate-verify` /
  `ssl-hostname-mismatch` / `ssl-other`; `url-error`; `unknown`). Raw exception text never returned.
- Added `_log_auth_event(...)`: emits `logger.info("google.auth.verify", extra={...})` with only
  correlation_id, stage, outcome, duration_ms, proxy_present, custom_ca_present, reason. No tokens,
  nonces, cookies, secrets, or raw exception text.
- Instrumented `verify_google` in three stages: `jwks` (not-configured → 503; connection-failure → 503
  with reason code), `jwt-decode` (rejected → 401 with exception class name), `claims` (rejected → 401).
- Instrumented `google_login`: `challenge` (missing-cookie / not-consumed → 401), `session` (created).
- Client-facing messages unchanged and generic (`from None` prevents exception-chaining leaks).

**`backend/tests/test_account.py`**

- Added 8 deterministic tests (16 total): JWKS failure reason-code whitelisting; connection failure →
  sanitized 503 with `X-Request-ID` correlation; invalid audience/issuer/expiry → 401; invalid
  signature → 401 (`InvalidSignatureError`); missing nonce → 401 (`MissingRequiredClaimError`);
  missing/unconsumed challenge cookie → 401; successful session creation without secrets in logs.

**Verification**

```
cd backend
mv .env .env.saved && DATABASE_URL=sqlite:////tmp/opencode/ci.sqlite python3 -m pytest tests/test_account.py -q
# 16 passed
DATABASE_URL=sqlite:////tmp/opencode/ci.sqlite python3 -m pytest tests/ -q --ignore=tests/test_gold_paper.py
# 73 passed (test_gold_paper excluded: USGOLD simulator deps absent, documented environment limitation)
```

`backend/.env` restored unchanged; nothing from it committed. No secrets, tokens, nonces, cookies, or
raw exception text logged, tested, or committed.

### Review of `docs/chatgpt/pr24_issue25_patch_Dec8_0134pm.md`

That report claims commits `6929d86`, `e55fb86`, `2e8a9e9` ("dedicated stderr handler", "structured
formatter", "formatted-logging regression test", "81 backend tests passed", GitHub Actions run #121).
**None of these are present in this repository.** `git cat-file -t` returns "not a valid object name"
for all three commit IDs. The actual auth diagnostic commits on this branch are:

- `79aa95b fix(auth): correlate Google login responses and bound diagnostics` — adds `X-Request-ID`
  response header, `_auth_error()` safe opaque error helper, bounded reason-code whitelist,
  presence-only env checks (`name in os.environ`).
- `680b3d7 test(auth): cover correlation and diagnostic bounds` — tests env-presence detection,
  reason-code bounds (no private data in output), `X-Request-ID` header/log correlation.

There is no dedicated stderr handler, no custom logging formatter, and no formatted-logging regression
test beyond what is in `test_account.py`. The original Google-login 503 remains **unresolved**. Do not
authorize merging PR #24 based on the ChatGPT report; production verification gates (worker stderr
capture, controlled login with matching `X-Request-ID` + sanitized JWKS diagnostic) still require
PythonAnywhere access.

## Working rules

1. **Evidence-gated.** Do not implement a fix until the failing stage or configuration difference is
   demonstrated. Record facts, hypotheses and ruled-out explanations separately.
2. **Keep concerns separate.** Backend 503, GIS lifecycle and COOP/popup behavior are three
   investigations. Do not let one explain another without a reproducible chain.
3. **No unsafe production action.** Do not change OAuth credentials, database contents, packages or
   worker configuration as exploration. Read-only inspection only unless the user approves a change.
4. **No secrets.** Never print or commit ID tokens, authorization headers, cookies, nonce values,
   client secrets, full environment dumps or raw exception representations. Log class names,
   whitelisted reason codes (errno name, SSL error category, upstream HTTP status), durations and
   presence flags only.
5. **Runtime separation.** CLI facts are CLI facts. Worker facts must come from the worker.
6. **Do not blindly increase timeouts, suppress the 503, or install unrelated packages.**

## First actions

```bash
cd /home/citrixlabph/trade        # or the downstream checkout
git fetch --all --prune
git status --short --branch
# confirm the current branch/commit before changing anything
git rev-parse HEAD
```

Then, in order:

1. Read `docs/google/issue-25-remediation-plan.md` and the supporting review.
2. Confirm Phase 0 ownership finding is recorded above (complete).
3. Execute **Phase 1/2** only if PythonAnywhere access is available in this environment: capture
   worker configuration and compare it with the CLI. Record facts in the plan's change log.
4. If worker access is unavailable, the code-side work above is complete; report exactly which plan
   phases are blocked and what evidence is needed to unblock them.

## Local environment cautions

- `backend/.env` is a production-style configuration and may not load with the current code. For
  tests, move it aside and use temporary SQLite, matching CI:
  ```bash
  cd backend
  mv .env .env.saved && trap 'mv .env.saved .env' EXIT
  DATABASE_URL=sqlite:////tmp/opencode/ci.sqlite python3 -m unittest discover -s tests
  ```
- The USGOLD simulator dependencies may be absent, so `test_gold_paper` can fail to import. That is
  an environment limitation, not a regression.
- The Chromium suite needs `@playwright/test` and browsers; install only if the user asks.

## Deliverables for this session

- A short Phase 0 ownership finding (repo, branch, commit, runtime) — recorded above.
- Diagnostics and tests implemented, with commands and results — recorded above.
- An updated change-log row in the remediation plan — recorded in `docs/google/issue-25-remediation-plan.md` §7.
- A final status: which phases are complete, which are blocked, and the exact next evidence needed — below.

## Phase status

| Phase | Status | Evidence needed to unblock |
|---|---|---|
| Phase 0 — ownership | **Complete** | — |
| Phase 1 — capture PythonAnywhere worker config | **Blocked** | Web-tab facts: app type/Python version, virtualenv + interpreter, WSGI entry point, source dir + deployed revision, reload timestamp, error-log path + 503 traceback, effective non-secret settings |
| Phase 2 — CLI vs worker comparison | **Blocked** | Worker-side interpreter/PyJWT/cryptography versions, proxy vars, SSL/CA config, DNS/outbound network, JWKS reachability — captured inside the worker |
| Phase 3 — instrument + deterministic tests | **Complete** (code-side; worker verification pending) | Real worker sign-in with request-correlated sanitized logs |
| Phases 4–7 (root-cause fix, GIS/COOP audit, deployment) | **Blocked** | Phase 4 requires demonstrated worker cause; Phases 5–6 require browser/network evidence; Phase 7 requires deployment approval |

## Definition of done

The plan's exit condition is met only when dedicated Google-auth tests pass in the owning backend and a
deployed worker completes a verified browser sign-in with request-correlated, sanitized logs. Until
then, report the root cause and production fix as **unconfirmed**.
