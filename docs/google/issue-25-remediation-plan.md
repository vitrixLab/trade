# Google Sign-In 503 Remediation Plan

**Tracking:** [Downstream issue #18](https://github.com/Hopkins-Talent-Group/trade/issues/18)  
**Upstream source:** [vitrixLab/trade#25](https://github.com/vitrixLab/trade/issues/25)  
**Affected production flow:** `https://trade.thekeithhopkins.com/login` → PythonAnywhere API  
**Status:** Investigation required; root cause not yet confirmed  
**Last synthesized:** 2026-12-08

## 1. Objective

Resolve the HTTP 503 returned by Google credential verification, verify the complete Google Identity Services (GIS) popup flow, and provide safe deployment/rollback procedures.

The Google account chooser and challenge request work. The observed failure occurs after the browser posts the credential to `POST /api/v1/auth/google`. The plan deliberately separates the backend 503 from GIS initialization and COOP console warnings until evidence demonstrates a causal relationship.

## 2. Current evidence

### Confirmed observations

- `POST /api/v1/auth/google/challenge` returns HTTP 200 and provides the configured Google Client ID and a nonce.
- The challenge response sets `trade_google_challenge` as HttpOnly, Secure, SameSite=Lax, scoped to `/api/v1/auth`, with a 600-second lifetime.
- CORS allows `https://trade.thekeithhopkins.com` with credentials.
- `POST /api/v1/auth/google` is registered. A GET probe returning 405 is consistent with a POST-only endpoint.
- `GET /api/v1/health` returns 200.
- Production configuration points to `/home/vitrixlab/trade-data/research.sqlite`; read-only inspection found `users`, `workspaces`, `workspace_members`, `account_sessions`, and `google_login_challenges`.
- Production CLI settings report `ENVIRONMENT=production`, `DEBUG=false`, a configured Google Client ID, the expected frontend origin, and the expected SQLite path.
- Browser evidence shows `POST /api/v1/auth/google` returning HTTP 503 and the UI displaying “Google verification is temporarily unavailable.”
- A logged-out `GET /api/v1/auth/session` returning 401 is expected and is not by itself a defect.
- Deployed verifier code maps `PyJWKClientConnectionError` to HTTP 503 and `PyJWTError` to HTTP 401, using `PyJWKClient("https://www.googleapis.com/oauth2/v3/certs", timeout=15)`.
- From the PythonAnywhere CLI, curl to Google's JWKS endpoint returned HTTP 200 quickly; PyJWT 2.15.1 `get_jwk_set(refresh=True)` retrieved two keys.
- The inspected CLI virtualenv contains PyJWT 2.15.1 and cryptography 51.0.0. `requests` and `urllib3` were not installed; direct JWKS retrieval nevertheless succeeded.
- A targeted grep of the reported error log found no Google/JWKS/certificate/timeout matches. This is not proof that the worker had no exception or that the correct log was inspected.

### Unconfirmed hypotheses and evidence gaps

- The running PythonAnywhere web worker may use a different interpreter, virtualenv, source checkout, environment, dependency set, or outbound-network path than the CLI.
- A worker-specific or transient JWKS connection failure remains possible. CLI success proves only that retrieval worked in that CLI environment at test time.
- GIS reports repeated `google.accounts.id.initialize()` calls. This is a frontend lifecycle issue to investigate independently unless a causal connection is demonstrated.
- The browser reports COOP / `window.postMessage` warnings. Actual response headers and popup mode must be inspected before changing policy; these warnings are not proven to cause the backend 503.
- A reported request duration of roughly 37.84 seconds warrants profiling but does not establish a timeout cause.
- The PythonAnywhere Web-tab configuration and actual worker traceback have not yet been provided.

## 3. Investigation and implementation phases

### Phase 0 — Establish repository and deployment ownership

1. Inspect this downstream repository's code, deployment configuration, and documentation to determine whether it contains the affected frontend/backend or is only a related research/bootstrap repository.
2. Identify the authoritative source repository and deployed commit for the production application.
3. Do not implement authentication changes in this repository unless the relevant application code is actually present or this repository is explicitly designated as its implementation source.
4. Record repository, branch, commit SHA, deployment target, and responsible runtime for every finding.

**Exit condition:** The codebase and deployment that own the failing endpoint are identified. No speculative code change is made in an unrelated repository.

### Phase 1 — Capture the actual PythonAnywhere worker configuration

Collect, without exposing secrets:

- Web app type and configured Python version.
- Virtualenv path and resolved interpreter.
- WSGI/ASGI entry point and startup configuration.
- Source directory and deployed Git revision.
- Worker reload/restart state and timestamp.
- Actual application error-log path and relevant timestamped traceback.
- Effective non-secret runtime settings: environment mode, frontend origin, database path, and Google client ID presence (not its secret material).

Use the PythonAnywhere Web tab and worker-side diagnostics. Do not infer worker configuration from an interactive Bash shell.

**Exit condition:** Worker configuration and a relevant request-correlated log/trace are captured or a documented explanation states why they are unavailable.

### Phase 2 — Compare CLI and worker environments

From both contexts, compare:

| Dimension | CLI | Actual web worker |
|---|---|---|
| Python executable/version | Record | Record |
| Virtualenv | Record | Record |
| PyJWT version | Record | Record |
| Cryptography version | Record | Record |
| Relevant dependency versions | Record | Record |
| Application source path/revision | Record | Record |
| Effective non-secret settings | Record | Record |
| Database path | Record | Record |
| JWKS reachability/result | Record safely | Record safely |

Run diagnostics inside the actual worker process or through a temporary, access-controlled diagnostic path that is removed after use. Never expose environment dumps, filesystem secrets, tokens, cookies, or credentials in a public endpoint.

**Exit condition:** Any material CLI/worker difference is identified and tested, or differences are ruled out with evidence.

### Phase 3 — Instrument and reproduce verifier behavior

Add narrowly scoped structured diagnostics around:

1. JWKS fetch/key selection.
2. JWT signature and claim decoding.
3. Audience, issuer, expiry, and nonce validation.
4. Challenge-cookie lookup and challenge consumption.
5. Session creation after successful validation.

Log only safe fields such as correlation ID, stage name, exception class, elapsed duration, and a sanitized outcome. Do not log raw ID tokens, OAuth credentials, nonce values, challenge/session cookie values, authorization headers, or secrets.

Reproduce with:
- A valid Google credential from the supported browser flow.
- Invalid signature.
- Wrong audience.
- Wrong issuer.
- Expired token.
- Wrong nonce or missing/expired challenge cookie.
- Controlled JWKS unavailability in a test environment.

Do not use real user tokens in fixtures or logs.

**Exit condition:** The failing stage and exception class are established and each failure category has a deterministic test.

### Phase 4 — Correct backend failure semantics and root cause

- Treat JWKS/network/key-service unavailability as an infrastructure failure (503) with a sanitized diagnostic event.
- Treat invalid signature or invalid token claims (audience, issuer, expiry, nonce) as authentication failure (401).
- Avoid broad exception handling that turns programming errors into misleading authentication responses.
- Verify the behavior of the deployed PyJWT version and its JWKS client in the worker's actual runtime.
- Fix the demonstrated mismatch, connectivity, timeout, dependency, or code-path issue only after evidence identifies it.
- Do not blindly increase timeouts, suppress the 503, install unrelated packages, or alter production OAuth/database secrets without evidence.

**Exit condition:** Root cause is documented, remediation is minimal, and tests prove correct 401/503 mapping.

### Phase 5 — Audit frontend GIS lifecycle and request contract

- Find every `google.accounts.id.initialize()` call site.
- Ensure initialization occurs once per intended page/application lifecycle and is not repeated on renders or remounts.
- Review script injection/loading so multiple script instances do not initialize the same GIS client repeatedly.
- Confirm challenge uses exactly `POST /api/v1/auth/google/challenge`.
- Confirm credential submission uses exactly `POST /api/v1/auth/google`.
- Confirm both requests send credentials (`credentials: "include"` or the equivalent client abstraction).
- Confirm the browser sends the challenge cookie on the credential request. Inspect cookie presence/attributes without copying its value into logs, screenshots, or issue comments.
- Verify challenge expiry, retry, and replay behavior.

**Exit condition:** Browser network inspection confirms the expected route, credential mode, cookie behavior, and single initialization lifecycle.

### Phase 6 — Verify popup and security headers

1. Capture actual production response headers for the login document and relevant API responses.
2. Record COOP and COEP values and the GIS popup/redirect mode.
3. Reproduce the `window.postMessage` warning in the supported sign-in flow.
4. Determine whether the warning prevents popup communication or is benign.
5. Change COOP to a compatible policy such as `same-origin-allow-popups` only if the chosen GIS flow requires it and a controlled test confirms the fix.
6. Check that any header change does not weaken unrelated isolation/security requirements.

**Exit condition:** Supported popup flow completes without relevant messaging errors, or the warning is shown to be non-blocking and documented.

### Phase 7 — Tests, deployment, and rollback

Add or update tests, where the owning repository's test infrastructure permits:

- JWKS connection failure → 503.
- Invalid JWT/signature/claims → 401.
- Audience, issuer, expiry, and nonce validation.
- Challenge-cookie presence, scope, expiry, and consumption.
- Successful session creation and secure HttpOnly cookie attributes.
- No sensitive values in emitted diagnostics.
- GIS initialization is not repeated.
- Frontend requests use the correct routes and include credentials.

Before deployment:
- Record current deployed commit and configuration state.
- Run backend and frontend test suites and relevant lint/type checks.
- Deploy to a controlled/staging environment first when available.
- Verify the full browser flow and inspect sanitized worker logs.
- Deploy the minimal fix and reload the correct PythonAnywhere application only after approval.
- Keep a tested rollback commit/configuration and clear rollback trigger.

Rollback if valid sign-in regresses, invalid credentials are accepted, sensitive values appear in logs, or unrelated application behavior is affected. Restore the previous application revision/configuration and verify health and the prior authentication behavior.

## 4. Findings carried forward from PR #24 review

The backend account tests exercise signed login, invalid token claims and signatures, challenge replay, and session creation. PR #24 added checks that missing or expired challenges return 401 and that a Google signing-key connection failure returns a sanitized 503. Each new failure case leaves the caller without an authenticated session. [Implementation comment](https://github.com/vitrixLab/trade/pull/24#issuecomment-7496718268)

The production investigation still requires the following checks.

- Confirm the running worker accepts a valid credential with its matching one-time challenge and classifies failures correctly. Invalid credentials should return 401. Signing-key service outages should return a sanitized 503. Preserve unexpected exceptions in sanitized diagnostics.
- Test cookie attributes and challenge consumption, and verify diagnostics never contain ID tokens, cookies, nonce values, authorization headers, or secrets.
- Keep production-worker verification separate from CLI diagnostics. A successful CLI JWKS request does not establish that the running web worker uses the same interpreter, virtualenv, dependencies, source revision, settings, or network path.

The broader PR #24 findings about development-auth opt-in, VWAP semantics, and fixture provenance are separate work items. They should be tracked and fixed in their owning code/docs, but they are not evidence for or causes of the Google 503 unless a reproducible link is established.

**Exit condition:** Dedicated Google-auth tests pass in the owning backend repository, and the deployed worker completes a verified browser sign-in with request-correlated, sanitized logs. Until then, the root cause and production fix remain unconfirmed.

## 5. Production acceptance checklist

- [ ] Challenge endpoint returns 200 and sets the expected secure HttpOnly challenge cookie.
- [ ] Browser posts credential to the correct verification endpoint with credentials and challenge cookie.
- [ ] Valid ID token passes signature, audience, issuer, expiry, and nonce validation.
- [ ] Successful login creates a server-side session and sets the expected secure HttpOnly session cookie.
- [ ] Authenticated `/api/v1/auth/session` returns the account; unauthenticated/expired sessions return 401.
- [ ] Invalid, expired, wrong-audience, and wrong-nonce credentials fail safely with 401.
- [ ] JWKS unavailability returns a diagnosable 503.
- [ ] Logs contain no credentials, tokens, cookies, nonce values, or secrets.
- [ ] GIS initialization warning is eliminated or its lifecycle is documented.
- [ ] Supported popup flow works without relevant COOP messaging errors.
- [ ] Automated tests cover verifier mapping, nonce/cookie handling, and frontend initialization where feasible.
- [ ] Deployment verification and rollback steps are recorded.

## 6. Operational safety constraints

- Read production configuration and database state without mutation during diagnosis.
- Do not paste secrets, ID tokens, authorization headers, cookies, nonce values, or full environment dumps into terminal transcripts, issue comments, or documentation.
- Redact user identifiers and other sensitive values from logs and screenshots.
- Do not change production OAuth credentials, database contents, package installation, or worker configuration as an exploratory step.
- Do not interpret a healthy health endpoint or successful CLI JWKS request as proof that the worker's credential-verification path is healthy.
- Keep frontend GIS/popup warnings separate from the backend 503 unless a reproducible causal chain is established.

## 7. Evidence and change log

Update this section as work proceeds. Every new finding should include timestamp/timezone, environment (CLI/worker/browser), application revision, exact operation, sanitized result, and whether it is confirmed or a hypothesis.

| Date (UTC) | Environment | Finding/change | Status |
|---|---|---|---|
| 2026-12-08 | Production browser/API and PythonAnywhere CLI | Challenge succeeds; credential verification returns 503; CLI JWKS retrieval succeeds; worker traceback/configuration still missing | Investigation baseline |
| 2026-12-08 | CLI (local `vitrixLab/trade` checkout, revision `9724213ed`, backend tests against temporary SQLite) | Phase 0 complete: failing endpoint `POST /api/v1/auth/google` is owned by this repository at `backend/app/api/v1/endpoints/account.py` (`verify_google`/`google_login`); PythonAnywhere worker entry is `backend/pa_site.py` (`uvicorn.run("app.main:app", uds=DOMAIN_SOCKET)`, settings from `~/trade-data/.env`, `ENVIRONMENT=production`); worker access unavailable in this environment, so Phases 1/2 are blocked. Added narrowly scoped sanitized diagnostics (correlation id, stage, outcome, duration_ms, whitelisted reason code, proxy/CA presence only) around JWKS retrieval, JWT decode, claim policy, challenge handling and session creation; added 8 deterministic tests (connection failure → 503 with errno/http/ssl/timeout/unknown reason codes; invalid signature, audience, issuer, expiry, missing nonce → 401; missing/unconsumed challenge → 401; successful session creation; no tokens, nonces, cookies, or secrets in logs). `backend/tests/test_account.py`: 16 passed; full backend suite: 70 passed (`test_gold_paper` skipped: simulator deps absent, per handoff caveat). Root cause still unconfirmed without worker traceback. | Implemented — code-side only |

## 8. References

- [Upstream implementation issue #25](https://github.com/vitrixLab/trade/issues/25)
- [Downstream tracking issue #18](https://github.com/Hopkins-Talent-Group/trade/issues/18)
- [Google Identity Services documentation](https://developers.google.com/identity/gsi/web)
- [PyJWT documentation](https://pyjwt.readthedocs.io/)
- [PythonAnywhere help documentation](https://help.pythonanywhere.com/)

## 9. Independent review findings — PR #24 diagnostics refinement

Review of the diagnostics implementation at PR head `5bc6da5435b05ca78a75f5149c69a64475c4d9fe` identified three follow-up refinements. These are code-review findings, not evidence of the production root cause.

### F1 — Correlation ID is not yet returned to the browser

The backend generates and logs an opaque correlation ID, but the reviewed Google-login response path does not expose it in a response header. This prevents an operator from reliably matching a browser-observed 503 to the corresponding sanitized worker event.

**Recommended change:** Return a safe opaque request/correlation identifier (for example, `X-Request-ID`) on the Google credential endpoint response, including handled 401/503 responses where practical. Use one identifier consistently for the request and logs. Add tests that assert the header is present and matches the log event. Do not include tokens, nonce values, cookies, email addresses, or exception messages in the header.

**Implemented in P0:** The Google credential endpoint now returns an opaque 16-character hexadecimal X-Request-ID on success and handled 401/503 paths, using the same identifier as the sanitized structured log event. Tests assert header/log correlation and header presence. The header contains no user or authentication material.

### F2 — Environment-variable presence should test membership, not truthiness

The reviewed helpers use `os.environ.get(name)` truthiness to indicate proxy and custom-CA variable presence. An environment variable that exists but is empty is therefore reported as absent.

**Recommended change:** Use `name in os.environ` for presence-only telemetry. Keep values entirely out of logs. Add tests for absent, present-empty, and present-nonempty variables, restoring the test environment after each case.

**Implemented in P0:** Proxy and custom-CA telemetry now uses environment-name membership checks, so present-but-empty variables are detected. Values are never read or logged. Tests cover absent, present-empty, and present-nonempty cases.

### F3 — Keep TLS reason classification bounded and document the complete code set

The reviewed TLS mapper inspects the text of an `ssl.SSLError` to distinguish certificate-verification and hostname-mismatch cases. Raw messages are not logged, which is correct, but string matching should remain confined to that known exception class and return only fixed allow-listed categories. The remediation documentation should enumerate every possible output, including errno names, `os-error`, `http-<status>`, `timeout`, `ssl-certificate-verify`, `ssl-hostname-mismatch`, `ssl-other`, `url-error`, and `unknown`.

**Recommended change:** Add table-driven tests for the supported exception types and assert that arbitrary exception text, URLs, paths, and credential-like values never appear in logs or returned reason fields. Do not log raw exception strings.

**Implemented/refined in P0:** TLS inspection remains scoped to ssl.SSLError and fixed TLS categories. OS errors now return only an explicit allow-list (ECONNREFUSED, ETIMEDOUT, ENETUNREACH, EHOSTUNREACH, ECONNRESET, ECONNABORTED, EPIPE) or os-error. HTTP failures return http-<status>; timeouts return timeout; unclassified URL/exception cases return url-error or unknown. Tests cover representative categories and ensure arbitrary exception text/private paths are not returned.

### Review scope and non-findings

- The diagnostics and deterministic auth tests are valuable code-side progress; the PR workflow run for the reviewed commit completed successfully.
- The current implementation does not establish the production root cause. The actual PythonAnywhere worker configuration and request-correlated traceback are still required.
- GIS repeated initialization, challenge-cookie transport, and COOP/COEP popup behavior remain separate browser-side investigations. No causal link to the backend 503 has been established.
- Do not merge or deploy solely because code-side tests pass.

## 10. Phase scheduling framework and execution gates

This is a dependency-based schedule, not a promise of calendar completion. Durations are working estimates after the required access/evidence is available. The schedule owner should record the actual start/end timestamps and blockers in the change log. Phases 5 and 6 may proceed in parallel with Phases 1–4 if browser access is available.

| Priority / phase | Target window (working time) | Owner / required input | Deliverable | Dependency / exit gate |
|---|---:|---|---|---|
| P0 — Review refinements (F1–F3) | 0.5–1 day | Backend maintainer; PR branch access | Correlation header, env-presence tests, bounded reason-code tests/docs | Complete when tests prove correlation across response/logs and no sensitive values are emitted |
| P1 — Worker evidence (Phase 1) | 0.5 day after PythonAnywhere access | PythonAnywhere operator | Web-tab runtime configuration, deployed revision, reload state, actual error-log path and sanitized traceback | Blocked until authorized Web-tab/worker access; CLI evidence is not a substitute |
| P2 — Runtime comparison (Phase 2) | 0.5 day after P1 | Backend maintainer + operator | CLI/worker interpreter, venv, package, source, settings-presence and JWKS comparison | Complete when discrepancy is demonstrated or ruled out using worker-side evidence |
| P3 — Root-cause correction (Phase 4) | 0.5–1 day after P2 | Backend maintainer | Minimal code/config correction, regression tests, rollback note | Must be driven by the demonstrated worker failure; no speculative timeout/dependency/config changes |
| P4 — GIS/request audit (Phase 5) | 0.5 day; can parallelize | Frontend maintainer + browser operator | Initialization lifecycle fix, request route/credentials/cookie-presence evidence, retry behavior | Browser confirms one intended GIS initialization and correct challenge-cookie transport without exposing values |
| P5 — Popup/header audit (Phase 6) | 0.25–0.5 day; can parallelize | Frontend/deployment operator | Captured COOP/COEP headers, popup-mode reproduction, minimal justified change or documented non-blocking result | Change policy only after reproducible evidence; preserve required isolation controls |
| P6 — Staging, production verification and rollback (Phase 7) | 0.5–1 day after P3–P5 | Release owner + operator | CI results, staging/browser evidence, approved deployment, rollback checkpoint and post-deploy verification | Explicit deployment approval; valid sign-in and session check succeed; invalid credentials remain 401; JWKS outage remains diagnosable 503 |

### Scheduling rules

1. **Start now:** P0 is actionable entirely within PR #24 and does not require production access.
2. **Unblock P1:** Assign a named PythonAnywhere operator and obtain authorized Web-tab access. Until then P1/P2/P3/P6 remain blocked; do not schedule them as if CLI access were equivalent.
3. **Parallel work:** P4 and P5 can proceed while P1/P2 are being arranged, but their findings must remain separate from the backend 503 unless a reproducible causal chain is found.
4. **Evidence before change:** P3 begins only after P1/P2 establish the worker-side cause. Production settings, dependencies, database, and worker reloads remain unchanged during evidence collection.
5. **Release gate:** P6 requires P0–P5 exit criteria, passing relevant automated tests, an explicit deployment approval, a recorded pre-deploy revision, and a tested rollback trigger.
6. **Daily checkpoint while active:** Record owner, phase, status (`not started`, `in progress`, `blocked`, `complete`), next action, evidence link, and blocker. Escalate access blockers rather than silently shifting target dates.
7. **Completion is evidence-based:** Close Issue #25 only after a production browser sign-in creates a valid session, the session endpoint confirms it, invalid credentials are rejected, sanitized worker diagnostics correlate to the request, and rollback evidence is recorded.

### Current schedule snapshot (2026-12-08)

| Workstream | Status | Next action |
|---|---|---|
| P0 — F1–F3 review refinements | Implemented on PR #24 branch; GitHub Actions Integration tests in progress | Review CI result, run focused/full backend tests if needed, then request review |
| P1 — PythonAnywhere worker evidence | Prepared; blocked on authorized operator access | Follow docs/google/pythonanywhere-p1-evidence-checklist.md and capture Web-tab/worker-log evidence |
| P2 — CLI/worker comparison | Blocked by P1 | Capture the same runtime dimensions inside the worker |
| P3 — Root-cause correction | Blocked by P1/P2 | Fix only the confirmed discrepancy/failure |
| P4 — GIS/request audit | Pending browser evidence | Verify initialization count, request credentials, cookie presence and retry lifecycle |
| P5 — COOP/COEP audit | Pending response-header evidence | Capture actual headers and reproduce popup warning |
| P6 — release and rollback | Blocked by P3–P5 and approval | Stage, approve, deploy, verify, retain rollback |



## 11. P0 completion — PR #24 diagnostics refinements (8 December 2026)

P0 changes have been applied on the existing PR branch:

- Added X-Request-ID to Google credential success and handled 401/503 responses, using the same opaque identifier as sanitized log events.
- Changed proxy/custom-CA telemetry to environment-name membership checks; values are never read or logged.
- Bounded OS errno reason codes to an explicit allow-list plus os-error; retained TLS classification only for ssl.SSLError and fixed TLS categories.
- Added regression coverage for response/log correlation, success/failure headers, environment-variable presence, and bounded reason codes.

**Verification:** These changes are committed to the PR branch, but GitHub's file-write operation does not execute tests. Run in a clean checkout:
```bash
cd backend
.venv/bin/python -m pytest -q tests/test_account.py
.venv/bin/python -m pytest -q
```
Do not merge or deploy until those checks pass. P0 improves diagnostics only and does not establish the production 503 root cause.

## 12. P1 operator evidence runbook

P1 is prepared but remains blocked until an authorized PythonAnywhere operator can inspect the Web tab and worker logs. Follow docs/google/pythonanywhere-p1-evidence-checklist.md and attach only sanitized evidence. Do not create a public diagnostic endpoint, dump the process environment, expose secrets, or reload/change the application during evidence collection.
