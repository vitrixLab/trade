# Issue #25 review: Google Sign-In verification 503

**Repository:** `vitrixLab/trade`  
**Issue:** [#25 — Fix Google Sign-In verification 503 on PythonAnywhere and audit GIS popup integration](https://github.com/vitrixLab/trade/issues/25)  
**State:** OPEN  
**Report date:** 8 December 2026  
**Reviewed branch:** `fix/research-contracts-and-auth-matrix`  
**Reviewed commit:** `e61ecb72ad500d2a3e3ad5b38db3b9fdfcfa1fb4`  
**Scope:** Code-level review of the issue and the current PR branch. The PythonAnywhere web worker, Web-tab configuration, and production response headers were not accessible. Worker-runtime explanations remain hypotheses until verified.

## Executive assessment

The production 503 is most strongly associated with the backend's Google JSON Web Key Set (JWKS) retrieval path, rather than ordinary Google ID-token claim validation.

In `backend/app/api/v1/endpoints/account.py`, the verifier has two relevant HTTP 503 paths:

- `GOOGLE_CLIENT_ID` is missing.
- `google_keys.get_signing_key_from_jwt()` raises `PyJWKClientConnectionError`.

JWT decoding and claim-validation errors raised as `PyJWTError` map to HTTP 401.

The production challenge request returned the configured Google Client ID and a nonce. This makes a missing client ID less likely for the affected application runtime and points to JWKS retrieval as the leading failure boundary. It does **not** prove which exception occurred in the web worker: the worker traceback has not been captured.

The successful JWKS retrieval from the PythonAnywhere Bash CLI proves that the CLI process could reach Google's JWKS endpoint at the time of testing. It does not prove that the web worker uses the same interpreter, environment, network path, source revision, or runtime configuration.

The GIS initialization and COOP warnings should be investigated independently. Neither is evidence of the backend cause of the 503.

**Conclusion:** Keep Issue #25 open. The next milestone is a sanitized diagnostic reproduction in the actual PythonAnywhere worker, followed by a fix for the demonstrated cause.

## Evidence

### Production observations recorded in Issue #25

- `POST /api/v1/auth/google/challenge` returns HTTP 200 with a client ID and nonce.
- The challenge response sets `trade_google_challenge` with `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/api/v1/auth`, and `Max-Age=600`.
- `POST /api/v1/auth/google` returns HTTP 503 and the UI displays "Google verification is temporarily unavailable."
- `GET /api/v1/auth/session` returns HTTP 401 while logged out; this is expected.
- The deployed verifier uses `PyJWKClient(..., timeout=15)`.
- PythonAnywhere Bash CLI curl and PyJWT tests successfully retrieved Google's JWKS document; PyJWT 2.15.1 reported two keys.
- `requests` and `urllib3` were absent from the CLI environment, but direct PyJWT retrieval succeeded without them.
- A grep of the previously inspected error log found no Google/JWKS-related matches. This is inconclusive because the actual Web-tab error-log path and worker logging configuration were not confirmed.

### Backend code findings

| Observation | Location |
|---|---|
| Missing client ID and `PyJWKClientConnectionError` map to 503; `PyJWTError` maps to 401 | `backend/app/api/v1/endpoints/account.py` (`verify_google`) |
| Signing key is fetched before JWT decoding | `account.py` (`verify_google`) |
| JWT verification requires RS256, configured audience, accepted Google issuer, and required claims | `account.py` (`verify_google`) |
| Challenge nonce is compared and consumed during challenge-row processing | `account.py` (`google_login`) |
| Module-level JWKS client uses a 15-second timeout | `account.py` (module import) |
| JWKS connection failure is tested; upstream detail is not returned to the client | `backend/tests/test_account.py` |
| Missing, expired, and invalid challenge conditions have regression coverage | `backend/tests/test_account.py` |

### Frontend code findings

| Observation | Location |
|---|---|
| GIS initialization runs in an effect keyed by SDK readiness, challenge, and credential callback | `frontend/app/account/google-sign-in.tsx` (`GoogleSignIn`) |
| Cleanup clears the button container but does not reset global GIS initialization | `google-sign-in.tsx` (`GoogleSignIn`) |
| Parent increments a retry counter and uses it as the GIS component's React key, causing a remount after a failed credential submission | `frontend/app/account/account-panel.tsx` (`AccountPanel`) |
| Parent credential callback is memoized; callback identity changes are not established as the ordinary cause of repeated initialization | `account-panel.tsx` (`AccountPanel`) |
| Next.js configuration enables React Strict Mode and rewrites API requests; it does not configure COOP/COEP headers | `frontend/next.config.js` |

## Findings

### 1. JWKS retrieval is the leading failure boundary

The verifier obtains the signing key before attempting JWT decoding:

```python
key = google_keys.get_signing_key_from_jwt(credential)
claims = jwt.decode(...)
```

A `PyJWKClientConnectionError` during key retrieval produces HTTP 503. Signature, audience, issuer, expiry, and required-claim failures raised during decoding produce HTTP 401.

The successful challenge request demonstrates that the challenge endpoint could read the configured client ID. This makes a missing client ID less likely than a JWKS connection failure for the subsequent credential request.

**Evidence qualification:** The 503 response and code mapping strongly indicate the JWKS connection-error path, but the actual worker exception must be captured before declaring the precise cause.

### 2. JWKS failure diagnostics are missing

The verifier currently returns a generic 503 without useful server-side diagnostic context. Operators therefore cannot distinguish DNS, connection, timeout, TLS/certificate, upstream HTTP, or runtime-configuration failures.

Add narrowly scoped diagnostics around key retrieval. Log only safe metadata, such as:

- Correlation ID and elapsed milliseconds.
- Exception class name and, if safely available, cause class name (for example `PyJWKClientConnectionError` / `URLError`).
- A bounded reason code derived from a whitelist, never raw message text: `errno` name when present (for example `ECONNREFUSED`, `ETIMEDOUT`), an SSL error category (for example certificate-verify, hostname-mismatch, other), or the upstream HTTP status if a response was received.
- Presence (not values) of `HTTP_PROXY`, `HTTPS_PROXY` and `NO_PROXY`.
- Whether a custom CA path is configured (boolean; not the path or file contents unless reviewed as safe).
- A deployment/runtime identifier where available.

Do not log Google credentials, raw ID tokens, challenge nonces, challenge cookies, session cookies, client secrets, raw environment values, or unsanitized exception representations. Exception messages and `repr()` output may contain URLs or request details and should not be logged indiscriminately; map them to the whitelisted reason code instead.

Keep the client-facing 503 generic.

### 3. Worker-versus-CLI discrepancy is the leading operational hypothesis

The CLI test establishes connectivity for the CLI process only. Differences to check in the actual web worker include:

- Python executable, virtualenv, and installed PyJWT/cryptography versions.
- Source directory and deployed revision.
- Environment variables and settings-loading behavior.
- `HTTP_PROXY`, `HTTPS_PROXY`, and `NO_PROXY` presence.
- Python's default SSL certificate paths and any configured CA bundle.
- DNS resolution and outbound-network behavior.
- PythonAnywhere Web-tab startup and WSGI/ASGI configuration.

`PyJWKClient` uses Python's standard-library URL retrieval path. The absence of `requests` or `urllib3` is not a supported explanation for this failure.

The reported browser duration of approximately 37.84 seconds is an observation only. It does not establish retries, a 37-second backend timeout, or a direct relationship with the configured 15-second JWKS timeout.

### 4. GIS initialization has a lifecycle weakness, separate from the 503

The GIS SDK initialization is performed inside a React effect. Two concrete causes can lead to repeated initialization:

1. React Strict Mode can replay effects during development.
2. After a failed credential POST, the parent increments the retry counter used as the component's React key, remounting the GIS component while the page-level SDK remains loaded.

The parent callback is memoized, so the current code does not establish that callback identity changes during ordinary renders.

The cleanup clears the button DOM but does not reset global GIS initialization. Before adding a call to `google.accounts.id.cancel()`, verify its documented semantics and whether it is appropriate for the active popup/button flow.

**Recommendation:** Avoid remounting the entire GIS component merely to retry backend submission. Separate the SDK lifecycle from credential submission retries, and ensure each retry obtains a fresh challenge.

This is a valid frontend defect, but it does not explain the backend's JWKS exception mapping.

### 5. COOP behavior is not established by Next.js configuration alone

The inspected `next.config.js` does not configure COOP or COEP. Hosting infrastructure, a CDN, or a reverse proxy may still add response headers.

Capture the actual production response headers and reproduce the popup behavior before changing policy. Do not add `Cross-Origin-Opener-Policy: same-origin-allow-popups` solely to silence a console warning. First establish that the application's own policy is breaking popup communication.

A browser COOP warning is not evidence that the backend credential verification request failed because of COOP.

### 6. Challenge-cookie transport needs end-to-end verification

The backend requires the challenge cookie when processing the Google credential. The frontend uses same-origin relative URLs through the Next.js rewrite.

For same-origin `fetch`, the default credentials mode is `same-origin`, so same-origin cookies are already included. Explicit `credentials: "include"` may document intent, but it is not a demonstrated fix.

Verify in browser network evidence and safe backend diagnostics that the credential request includes the expected cookie. Do not copy, log, or expose its value.

## Hypothesis ranking

| Rank | Hypothesis | Confidence | Confirmation |
|---|---|---|---|
| 1 | Web worker encounters a JWKS retrieval connection failure | Medium-high | Capture exception class and safe cause metadata in the worker |
| 2 | Worker uses a different interpreter, virtualenv, source revision, or environment from the CLI | Medium | Compare worker runtime facts with CLI facts |
| 3 | Transient Google/network failure at request time | Medium-low | Correlate sanitized logs across controlled reproductions |
| 4 | Verifier implementation defect | Low | Reproduce against a controlled JWKS response and valid test token |

These are investigation priorities, not measured probabilities.

**Not supported as explanations for the observed 503:**

- Invalid signature, audience, issuer, expiry, or required claims: these are handled by the `PyJWTError`/401 path.
- Missing `requests` or `urllib3`: not required for the tested PyJWT retrieval path.
- COOP: a browser popup concern, not an explanation for the backend JWKS connection-error mapping.
- Repeated GIS initialization: a frontend lifecycle concern, not an explanation for the backend 503.

## Recommended remediation sequence

### Phase 1 — Instrument the actual worker safely

Add narrowly scoped diagnostics around JWKS retrieval. Record exception type, safe cause type, a whitelisted reason code (errno name, SSL error category, or upstream HTTP status), elapsed time, correlation ID, proxy variable presence, CA-path presence and a runtime identifier. Do not log raw exception representations, tokens, cookies, nonces, secrets, or environment values.

### Phase 2 — Reconcile PythonAnywhere runtime

Inspect the Web tab and establish:

1. Application type and Python version.
2. Configured virtualenv.
3. Source/code directory.
4. WSGI or ASGI startup configuration.
5. Actual error-log path.
6. Reload time and worker state.
7. Runtime interpreter and PyJWT version.
8. Source revision or deployment identifier.
9. Relevant environment and database configuration.

Compare these with the successful CLI environment. Do not assume shell working directory, virtualenv, or `.env` loading behavior matches the web worker.

### Phase 3 — Reproduce and isolate

- Trigger a fresh browser sign-in after diagnostics are deployed.
- Correlate the credential POST with the worker log using a request/correlation ID.
- Identify whether the failure is DNS, connection, timeout, TLS, HTTP, or another cause.
- Verify JWKS retrieval using the actual worker runtime.
- Verify challenge-cookie presence without exposing its value.
- Confirm both requests reach the expected backend routes.

Do not manually start a second production server as a substitute for the configured PythonAnywhere worker.

### Phase 4 — Fix only the demonstrated backend cause

Correct the virtualenv/startup configuration, CA configuration, proxy/network path, or other setting only when the evidence identifies it.

Do not blindly increase the timeout, suppress the 503, install unrelated packages, or change Google Cloud OAuth settings without evidence.

Consider JWKS caching or bounded startup warm-up only after understanding the existing retrieval behavior. Any warm-up must fail safely and must not prevent unrelated application functionality from serving.

### Phase 5 — Stabilize the GIS lifecycle

- Avoid remounting the GIS component after every failed backend request.
- Separate SDK loading/initialization from credential submission retries.
- Ensure initialization corresponds to the active challenge.
- Use documented GIS cancellation behavior only where appropriate.
- Preserve obsolete-callback protection.
- Test retries, unmount/remount, and Strict Mode.
- Ensure each retry obtains a fresh challenge and the previous challenge cannot be reused.

### Phase 6 — Verify popup headers and session lifecycle

- Capture actual production COOP/COEP headers.
- Reproduce and diagnose the popup warning.
- Change policy only if measured behavior requires it.
- Verify challenge-cookie transport, successful session creation, and authenticated session retrieval.

## Acceptance criteria

| Criterion | Current status | Required outcome |
|---|---|---|
| Challenge endpoint returns 200 | Observed | Continue to pass |
| Challenge cookie has expected attributes | Observed | Continue to pass |
| Credential POST includes challenge cookie | Not evidenced end to end | Verify in browser and backend |
| Valid ID token passes signature and claim validation | Code/tests exist | Verify controlled real sign-in |
| Nonce is matched and consumed once | Code/tests exist | Preserve regression coverage |
| Successful login creates a session | Code/tests exist | Verify production session creation |
| Session endpoint returns authenticated account | Not evidenced in production | Verify after successful sign-in |
| Invalid JWT claims return 401 | Tested | Preserve |
| JWKS connection failure returns 503 | Tested | Preserve |
| Worker-side 503 is diagnosable | Not implemented | Add sanitized diagnostics |
| Sensitive authentication data is absent from logs | Not demonstrated | Audit and test redaction |
| Worker and CLI runtime differences are understood | Not verified | Record and reconcile facts |
| GIS initialization lifecycle is stable | Not yet fixed | Test retries, remounts, Strict Mode |
| Popup messaging works | Not measured | Verify in supported browsers |
| COOP/COEP policy is understood | Not measured | Capture production headers |
| Deployment and rollback are documented | Existing runbook; issue-specific verification incomplete | Add targeted deployment and rollback steps |

## Verification performed

The review covered the current PR branch and the referenced commit, including:

- `backend/app/api/v1/endpoints/account.py`
- `backend/tests/test_account.py`
- `frontend/app/account/google-sign-in.tsx`
- `frontend/app/account/account-panel.tsx`
- `frontend/next.config.js`
- Issue #25 and its recorded production observations

The review confirmed the verifier's exception mapping, nonce processing, module-level JWKS client, existing connection-failure test, GIS effect and retry-key remount, and the absence of COOP/COEP configuration in the inspected Next.js configuration.

No production configuration, database, OAuth credentials, or deployed code was changed.

## Evidence limitations

The following remain unavailable or unverified:

- Actual PythonAnywhere worker traceback.
- Actual worker interpreter, virtualenv, installed packages, and source revision.
- Actual worker proxy, DNS, and CA configuration.
- PythonAnywhere Web-tab startup and WSGI/ASGI configuration.
- Actual production COOP/COEP response headers.
- Browser evidence confirming the challenge cookie on the credential POST.
- A successful production Google login and resulting authenticated session.

Accordingly, worker-runtime discrepancy remains the leading operational hypothesis, not a confirmed root cause.

## Final recommendation

Keep Issue #25 open. The next meaningful milestone is a diagnostic reproduction in the actual PythonAnywhere web worker, not another speculative configuration change.

1. Capture sanitized JWKS failure diagnostics from the worker.
2. Reconcile worker runtime and configuration with the successful CLI environment.
3. Reproduce the failure and identify its cause.
4. Implement and test the narrow backend fix.
5. Stabilize the GIS initialization and retry lifecycle.
6. Verify challenge-cookie transport, session creation, and popup behavior.
7. Document deployment verification and rollback.

This keeps the backend incident, frontend lifecycle defect, and popup security-header investigation separate and evidence-driven.
