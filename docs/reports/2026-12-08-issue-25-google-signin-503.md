# Issue #25 review: Google Sign-In verification 503

**Repository:** `vitrixLab/trade`
**Issue:** [#25](https://github.com/vitrixLab/trade/issues/25) — "Fix Google Sign-In verification 503 on PythonAnywhere and audit GIS popup integration"
**State:** OPEN, no comments
**Report date:** 8 December 2026
**Scope:** Code-level synthesis of the issue against the current branch (`fix/research-contracts-and-auth-matrix`, `f9a543a`). The PythonAnywhere worker and Web-tab configuration are not reachable from this machine, so worker-runtime claims remain hypotheses, not findings.

## Executive assessment

The 503 is not a Google credential-validation failure. In the verifier, a 503 is raised only when the JWKS endpoint cannot be reached (`PyJWKClientConnectionError`) or when `GOOGLE_CLIENT_ID` is missing. Signature, audience, issuer, expiry and required-claim failures all map to 401. Since the challenge endpoint returned the client ID and nonce, the client ID is configured, which leaves **JWKS retrieval from the web worker** as the failure boundary.

The successful JWKS fetch in the PythonAnywhere Bash CLI proves that shell can reach `googleapis.com`; it does not prove the WSGI worker can, because the two processes may differ in proxy environment, CA bundle, DNS path, interpreter or code revision. The issue is right to keep that distinction.

The two frontend warnings are separate defects and, on the current code, are explainable without being the cause.

## Evidence

### Confirmed by the issue (production observations)

- Challenge `POST /api/v1/auth/google/challenge` → 200 with client ID and nonce; challenge cookie is HttpOnly, Secure, SameSite=Lax, Path `/api/v1/auth`, Max-Age 600.
- Credential `POST /api/v1/auth/google` → 503, UI shows "Google verification is temporarily unavailable."
- Deployed verifier maps `PyJWKClientConnectionError` → 503 and `PyJWTError` → 401, with `PyJWKClient(..., timeout=15)`.
- CLI: curl to Google JWKS → 200; PyJWT 2.15.1 `get_jwk_set(refresh=True)` retrieved two keys. `requests`/`urllib3` are not installed.
- Error-log grep for Google/JWKS/timeout terms found nothing (inconclusive; log path/worker logging unconfirmed).

### Independently verified in code

| Observation | Location |
| --- | --- |
| 503 only for unconfigured client ID or `PyJWKClientConnectionError`; 401 for `PyJWTError` | `backend/app/api/v1/endpoints/account.py:127-143` |
| Nonce equality is enforced later by consuming the challenge row | `account.py:183-186` |
| Single module-level `PyJWKClient` with a 15 s timeout; first fetch is synchronous in the login request | `account.py:23` |
| 503 mapping is tested and the upstream detail is not leaked to the client | `backend/tests/test_account.py:126-133` |
| Invalid/reused/expired nonces are covered as 401s | `backend/tests/test_account.py` |
| GIS `initialize()` runs in an effect keyed on `[sdkReady, challenge, onCredential]`; cleanup only clears the button DOM | `frontend/app/account/google-sign-in.tsx:41-51` |
| The parent remounts `GoogleSignIn` with a retry counter as its React key after a failed Google POST | `frontend/app/account/account-panel.tsx` (compiled: `jsx(GoogleSignIn, { onCredential }, retry)`) |
| No COOP/COEP response headers are configured by the Next.js app | `frontend/next.config.js` (rewrites only) |

## Findings

### 1. Failure boundary is JWKS retrieval, not token validation

`verify_google` fetches the signing key before decoding. A 503 therefore means the key fetch raised `PyJWKClientConnectionError`, not that the token was rejected. Any investigation that focuses on Google client IDs, redirect URIs or token contents is looking in the wrong place. The nonce, audience and issuer checks would produce 401, and the nonce is in fact checked at the challenge-row consumption step.

### 2. The verifier has no diagnostics

There is no logging around the key fetch. The client sees a generic 503 and the operator sees nothing in the application log, which is exactly why the root cause is still unconfirmed. The issue's requested "narrowly scoped, sanitized diagnostics" is the highest-value next change.

### 3. Worker versus CLI environment is the leading explanation

`PyJWKClient` uses `urllib`, so the missing `requests`/`urllib3` is irrelevant. What can differ between the worker and the CLI shell:

- `HTTPS_PROXY` / `HTTP_PROXY` / `NO_PROXY` presence (PythonAnywhere may route outbound traffic differently per process),
- CA bundle (`SSL_CERT_FILE`, `REQUESTS_CA_BUNDLE` is irrelevant to urllib; `ssl.get_default_verify_paths()` matters),
- DNS and outbound allowlist behavior in the worker,
- the worker's interpreter, virtualenv, source checkout and PyJWT version.

The reported 37.84 s browser finish is consistent with retries or a hanging connection before the 15 s client timeout surfaces.

### 4. The "initialize() called multiple times" warning is explainable

The effect re-runs whenever `onCredential` changes identity, and after a failed Google POST the parent increments a retry counter used as the component's React key, remounting it. React StrictMode also double-invokes effects in development. The cleanup does not call `google.accounts.id.cancel()`. This is a real lifecycle defect but a consequence of the retry loop, not the cause of the 503.

### 5. COOP is unproven and currently unconfigured

The app sets no `Cross-Origin-Opener-Policy` header. The browser warning therefore needs to be compared with the actual response headers first; blindly adding a policy could break the GIS popup. `same-origin-allow-popups` is a candidate only if measurements show our own COOP is severing `window.opener`.

## Hypothesis ranking for the 503

| Rank | Hypothesis | Confidence | How to confirm or refute |
| --- | --- | --- | --- |
| 1 | Worker cannot reach the Google JWKS endpoint (proxy/CA/DNS path differs from CLI) | Medium-high | Log exception class and cause in the worker; print proxy variable names and CA path presence; reproduce inside worker |
| 2 | Worker runs different code, venv or interpreter than expected | Medium | `pa website get`, `sys.executable`, `sys.path[0]`, PyJWT version, source revision |
| 3 | Transient Google/network failure at request time | Medium | Retry with diagnostics; correlate timestamps |
| 4 | A verifier code defect | Low | Happy path works with a fetched JWK set; mapping is tested |

**Ruled out as causes of the 503:** JWT signature/audience/issuer/expiry/nonce rejection (those are 401), missing `requests` (urllib is used), COOP (browser-level), repeated GIS initialization (frontend-only).

## Recommended next steps

1. **Add sanitized diagnostics** in `verify_google`: on `PyJWKClientConnectionError`, log the exception class, a truncated `repr(exc)` / `repr(exc.__cause__)`, elapsed milliseconds, whether proxy environment variable *names* are set, and whether a CA file is configured. Never log the credential, nonce, cookies or secrets.
2. **Record worker runtime facts** once: interpreter, PyJWT version, source path/revision, proxy variable names, CA path presence, and database driver (the same reconciliation the SQLite report requested).
3. **Reload and reproduce** the browser sign-in, then correlate the logged exception with the request time.
4. **Only then fix the cause.** Do not raise the timeout or suppress the 503. If the fetch is flaky rather than blocked, consider caching and a bounded startup warm-up that degrades to 503 rather than blocking.
5. **Frontend lifecycle:** guard `initialize()` with a ref keyed by `client_id`/`nonce`, call `google.accounts.id.cancel()` in cleanup if available, and avoid remounting the GIS component just to retry; reset state instead.
6. **Cookie/header hygiene:** the fetches are same-origin through the Next rewrite, so cookies are sent by default, but making `credentials: "include"` explicit documents the intent for both challenge and credential requests.
7. **COOP:** capture actual headers first, reproduce the warning, and change policy only if the popup flow is demonstrably broken.

## Acceptance-criteria status

| Criterion | Status |
| --- | --- |
| Challenge 200 and challenge cookie set | ✅ Observed |
| Browser posts credential with the challenge cookie | ⚠️ Not evidenced end to end |
| Valid ID token passes signature/audience/issuer/expiry/nonce | ✅ Code path exists; nonce checked at row consumption |
| Successful login creates a session cookie | ✅ Code path; not evidenced in production |
| Session endpoint 200 after login, 401 only when unauthenticated | ✅ Code/tests; production 401 while logged out is expected |
| Invalid/expired/wrong-audience/wrong-nonce → 401; JWKS outage → diagnosable 503 | ⚠️ Mapping is correct and tested, but the 503 is not diagnosable yet |
| No credentials/tokens/cookies/nonces in logs | ⚠️ No logs at all today; keep it that way when adding diagnostics |
| GIS initialization warning eliminated or explained | ⚠️ Explained in code; not yet fixed |
| Popup messaging works without COOP errors | ❌ Not measured |
| Automated tests for verifier mapping, nonce/cookie, frontend init | ⚠️ Verifier mapping and nonce exist; frontend init coverage is limited to e2e stubs |
| Deployment verification and rollback documented | ⚠️ Runbook exists; issue-specific rollback not documented |

## Verification performed for this report

- Read `account.py`, `google-sign-in.tsx`, `account-panel.tsx` (compiled), `next.config.js`, and the account tests on the current branch.
- Grepped for COOP/COEP headers: none configured.
- Cross-checked the issue's production observations against the code paths that could produce each status code.
- No production configuration, database or code was changed.

## Evidence limitations

The worker traceback, Web-tab configuration and real response headers were not available. Everything about the worker runtime in this report is a ranked hypothesis; the code-level facts are verified.
