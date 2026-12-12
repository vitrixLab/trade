# OpenCode local CLI instructions: remediate Google Sign-In (Issue #25)

**Repository:** `vitrixLab/trade`  
**Related pull request:** [#24 — Correct research data contracts and verify the API authorization matrix](https://github.com/vitrixLab/trade/pull/24)  
**Related incident:** [Issue #25 — Fix Google Sign-In verification 503 on PythonAnywhere and audit GIS popup integration](https://github.com/vitrixLab/trade/issues/25)  
**Investigation report:** [2026-12-08-issue-25-google-signin-503.md](../reports/2026-12-08-issue-25-google-signin-503.md)  
**Intended execution environment:** OpenCode running in a local checkout of this repository.

This document is an execution brief for OpenCode. It is not evidence that the production incident has been fixed. The production PythonAnywhere worker traceback and runtime configuration are still required to identify the exact cause of the HTTP 503.

---

## 1. Mission

Use the local CLI to investigate and implement the smallest evidence-backed remediation for Google Sign-In, while preserving the API contracts and security boundaries introduced or verified by PR #24.

Work in this order:

1. Establish the exact checkout, branch, PR #24 head, and working-tree state.
2. Read Issue #25, this report, the complete PR #24 diff, and relevant repository documentation before editing.
3. Reproduce and test the backend and frontend behavior locally.
4. Add safe diagnostics around the Google JWKS retrieval boundary.
5. Determine whether the failure is reproducible in the local runtime; do not infer that a successful local/CLI request proves the PythonAnywhere web worker is healthy.
6. Fix only causes supported by evidence.
7. Stabilize Google Identity Services (GIS) initialization and retry lifecycle independently of the backend 503.
8. Verify challenge-cookie transport, nonce single-use behavior, session creation, and popup/header behavior.
9. Run focused and full relevant test suites, lint/type checks, and build checks.
10. Commit the completed changes on the existing PR #24 branch, or create a clearly scoped follow-up branch/PR if the change should not be mixed into PR #24.

Do not merge or deploy as part of this task.

## 2. Required preflight

Run from the repository root and record the output in your work notes:

```bash
git status --short --branch
git remote -v
git branch --show-current
git log -8 --oneline --decorate
git rev-parse HEAD
```

Confirm that the checkout is the intended `vitrixLab/trade` repository and identify the PR #24 head commit. At the time this instruction was written, PR #24 was open and its head was `9724213ed5a0c1129b896e542179e72f37031861`. If the branch has advanced, use the current GitHub PR head rather than resetting or force-pushing.

Do not overwrite uncommitted user changes. If the working tree is dirty, inspect and preserve those changes; do not stash, reset, clean, or checkout over them without explicit authorization.

Read, at minimum:

- `docs/reports/2026-12-08-issue-25-google-signin-503.md`
- `docs/google/google-sign-in-incident-2026-12-08.md`, if present
- the complete PR #24 diff and its changed files
- `backend/app/api/v1/endpoints/account.py`
- `backend/app/core/config.py`
- `backend/app/core/security.py`
- `backend/app/db/accounts.py` and the account database/session modules
- `backend/tests/test_account.py`
- `frontend/app/account/google-sign-in.tsx`
- `frontend/app/account/account-panel.tsx`
- `frontend/next.config.js`
- project-specific backend/frontend test, lint, build, and deployment instructions.

Use the repository's actual package manager, lockfiles, Python virtual environment, and documented commands. Do not guess commands if the project scripts define them.

## 3. Preserve PR #24 security and contract changes

PR #24 is broader than Google authentication. Do not regress or casually rewrite its work:

- Preserve the explicit API authorization matrix and its OpenAPI coverage test.
- Preserve role enforcement for research bearer endpoints.
- Preserve the development-only, opt-in, loopback-restricted test identity. Never enable anonymous development auth in production.
- Preserve the production configuration guard that rejects `ENABLE_DEV_AUTH` outside development.
- Preserve one-time Google challenge/nonce validation and the challenge-cookie security attributes.
- Preserve sanitized 503 behavior for JWKS connection failures; do not expose upstream exception details to clients.
- Preserve explicit `not_implemented` results for unfinished AI tasks.
- Preserve illustrative/non-authoritative order and position fixture labeling.
- Preserve the C++ typical-price naming correction and the distinction that session VWAP comes from market data.

Before changing any shared code, inspect the PR #24 tests and add regression coverage for any behavior affected. Avoid unrelated refactors.

## 4. Backend: diagnose the actual 503 boundary

### Existing behavior to verify

Inspect `verify_google` in `backend/app/api/v1/endpoints/account.py` and confirm the current code still follows this sequence:

1. Reject missing Google client configuration with the existing safe error.
2. Obtain the signing key from the configured Google JWKS endpoint.
3. Decode and validate the ID token using RS256, configured audience, accepted Google issuer values, and required claims.
4. Validate the challenge nonce against the server-side one-time challenge record and consume it according to the existing expiry/single-use rules.
5. Create the authenticated session only after all checks pass.

The known exception distinction is important: a JWKS connection failure is mapped to HTTP 503, while JWT verification/claim failures are mapped to HTTP 401. Keep this distinction unless code inspection and tests prove a defect.

### Add narrowly scoped, safe diagnostics

Instrument only the JWKS retrieval boundary. Diagnostics should be structured and bounded, and must never include:

- raw Google ID tokens or credentials;
- nonce values or challenge-cookie values;
- session cookies or session tokens;
- client secrets, signing keys, `.env` contents, or raw environment values;
- raw exception messages, `repr(exception)`, complete request/response objects, or arbitrary upstream response bodies.

Where available, record only:

- request/correlation identifier;
- elapsed milliseconds for the JWKS operation;
- exception class name;
- cause class name, not its message;
- a reason code selected from a strict whitelist:
  - known `errno` symbolic name (for example `ECONNREFUSED` or `ETIMEDOUT`);
  - SSL category (certificate verification, hostname mismatch, or other);
  - upstream HTTP status code if a response was received;
  - otherwise a generic/unknown category;
- boolean presence of `HTTP_PROXY`, `HTTPS_PROXY`, and `NO_PROXY` (never their values);
- boolean indication that a custom CA path is configured (never log the path or file contents);
- a non-secret deployment/runtime identifier, if the deployment system already provides one.

Use explicit type checks and bounded mapping. Do not parse arbitrary exception text to invent a reason code. Do not add a new logging dependency merely for this change. Keep the public response generic and preserve the current status-code contract.

Add tests that prove sensitive marker strings from mocked exception messages cannot appear in logs or HTTP responses, and that reason-code mapping is bounded for known and unknown exception types. If the logging framework supports capture in tests, assert the structured fields and redaction.

### Compare CLI and web-worker facts without assuming equivalence

A successful Bash CLI request to Google JWKS proves only that the CLI process could retrieve the key set at that time. It does not prove the web worker has the same:

- interpreter, Python version, virtualenv, or dependency versions;
- source directory or deployed revision;
- environment loading and settings;
- proxy-variable presence;
- SSL default CA paths or custom CA configuration;
- DNS and outbound-network path;
- WSGI/ASGI startup configuration.

Do not claim that missing `requests` or `urllib3` causes the failure; PyJWT's tested standard-library retrieval path worked without them.

If a safe diagnostic command or startup diagnostic is added, make it read-only, bounded, and free of secrets. Do not print all environment variables. Do not start a second production server as a diagnostic substitute for the configured PythonAnywhere worker.

The exact PythonAnywhere Web-tab settings, actual worker traceback, and worker runtime facts must be supplied/observed before selecting a worker-configuration fix. If those facts are unavailable, implement safe instrumentation and report the remaining production verification steps rather than guessing.

## 5. Backend test requirements

Extend the existing account tests (or the repository's current equivalent) to cover:

- successful token verification using controlled test keys/JWKS;
- wrong signature, audience, issuer, expiry, and missing required claims -> 401;
- missing, expired, mismatched, and replayed challenge -> rejected;
- challenge cookie missing from the credential request -> rejected;
- successful challenge is single-use;
- JWKS connection failure -> generic 503 and no authenticated session;
- sanitized diagnostics for representative DNS/connection/timeout/TLS/upstream-status failures;
- unknown exception types produce a bounded generic reason code;
- no secret/token/cookie/nonce/raw exception message is logged or returned;
- session creation occurs only after token and nonce validation.

Use generated test keys and mocks. Never use a real user's Google credential in tests, logs, fixtures, commits, or issue comments.

## 6. Frontend: correct GIS lifecycle separately

Inspect `GoogleSignIn` in `frontend/app/account/google-sign-in.tsx` and `AccountPanel` in `frontend/app/account/account-panel.tsx`.

The reviewed implementation has a lifecycle weakness:

- GIS initialization is in an effect tied to SDK readiness, challenge, and credential callback.
- Cleanup clears the button container but does not undo the global GIS initialization.
- The parent retry counter is used as the GIS component's React key, so a backend submission retry remounts the GIS component while the page-level GIS SDK remains loaded.
- React Strict Mode may replay effects in development.
- The parent credential callback is memoized; do not assert callback identity changes are the established cause without new evidence.

Implement a lifecycle that:

1. Loads the GIS SDK once using the existing project conventions.
2. Separates SDK loading/initialization from backend credential submission retries.
3. Does not force a full GIS component remount just because the backend POST failed.
4. Associates the credential callback with the currently active challenge and prevents stale callbacks from being accepted.
5. Obtains a fresh challenge for a retry; never reuse a consumed/expired challenge.
6. Handles component unmount and stale asynchronous work safely.
7. Avoids duplicate initialization under React Strict Mode and ordinary rerenders.
8. Renders the GIS button reliably after initialization and cleans up only resources owned by the component.
9. Preserves accessible loading, error, and retry states.

Do not call `google.accounts.id.cancel()` or another GIS cancellation API merely because it exists. First verify its documented semantics and that it is appropriate for this popup/button flow. Do not suppress warnings as a substitute for fixing lifecycle ownership.

Add or update frontend tests using the existing test framework. Cover SDK initialization count, Strict Mode/effect replay where feasible, rerenders, retry without remount, fresh challenge per retry, stale callback rejection, unmount cleanup, and successful/failed credential submission.

## 7. Cookie, popup, and security-header verification

### Challenge cookie

The backend currently sets a challenge cookie with security attributes including HttpOnly, Secure, SameSite=Lax, scoped Path, and bounded Max-Age. Preserve the server-side security model.

The frontend uses same-origin relative API paths through the Next.js rewrite. Browser `fetch` defaults to `credentials: "same-origin"` for same-origin requests, so adding `credentials: "include"` is not automatically a fix.

Verify that:

- the challenge response sets the expected cookie;
- the credential POST is same-origin and carries the cookie;
- the cookie path/domain/security attributes permit the intended request;
- the server sees cookie presence without logging its value;
- the challenge is consumed exactly once.

Do not weaken Secure, HttpOnly, SameSite, Path, or expiry settings to make a test pass. Do not expose cookie values in browser screenshots, terminal output, test snapshots, logs, or issue comments.

### COOP / popup

The inspected Next.js configuration did not itself configure COOP/COEP, but hosting infrastructure may add response headers. Capture actual production response headers before proposing a change.

Do not add `Cross-Origin-Opener-Policy: same-origin-allow-popups` solely to silence a console warning. Reproduce the popup behavior in supported browsers and establish that the actual response policy is responsible before changing it. Treat popup/COOP warnings as a separate frontend/browser investigation, not as proof of the backend 503 cause.

## 8. Local verification and quality gates

Run focused tests first, then all relevant suites. At minimum:

- backend account/auth tests;
- backend authorization matrix tests;
- full backend test suite;
- frontend unit/component tests covering Google Sign-In;
- frontend lint and type-check;
- frontend production build;
- C++ tests only if C++ files or build behavior were changed.

Use the documented commands and report exact commands, exit status, and test counts. Do not claim tests passed unless they were actually run. Do not alter tests merely to make incorrect behavior pass.

Review the final diff for:

- accidental secrets, credentials, cookies, tokens, or environment values;
- weakened auth/cookie/CORS/security settings;
- production-only behavior accidentally enabled locally or vice versa;
- unrelated PR #24 regressions;
- unbounded logging or exception leakage;
- stale comments/docs;
- lockfile churn unrelated to the fix.

## 9. Deployment and rollback: document, do not execute

Do not access or mutate production infrastructure as part of this local coding task. Do not edit production `.env`, database files, OAuth console settings, PythonAnywhere Web-tab configuration, or live worker processes. Do not install packages on the production host or reload/restart the live application.

If a code fix is established, update the deployment documentation with an operator-run checklist:

1. Confirm the exact commit and deployment source directory.
2. Confirm PythonAnywhere Web-tab interpreter, virtualenv, WSGI/ASGI entry point, and error-log path.
3. Back up relevant configuration securely without copying secrets into the repository.
4. Deploy through the repository's established procedure.
5. Reload only through the documented control plane and record the reload time.
6. Trigger a fresh Google sign-in and correlate the request with sanitized worker logs.
7. Verify challenge 200, credential POST success, authenticated session, and logout.
8. Verify invalid token/nonce rejection and absence of sensitive data in logs.
9. Capture actual popup/security headers and test supported browsers.
10. Roll back to the last known-good commit using the documented deployment process if acceptance checks fail.

Never include secrets or raw production configuration in the documentation.

## 10. Acceptance criteria

The work is complete only when all applicable items are demonstrated:

- [ ] Root cause of the production worker 503 is confirmed by worker-side evidence, or explicitly marked unresolved if access/evidence is unavailable.
- [ ] Backend JWKS diagnostics are structured, bounded, and redacted.
- [ ] Client-facing 503 remains generic; JWT/claim errors remain 401.
- [ ] Challenge nonce remains server-validated, expiring, and single-use.
- [ ] Challenge cookie security attributes are not weakened.
- [ ] A valid controlled login creates a session only after all verification succeeds.
- [ ] GIS initialization is stable across rerenders, Strict Mode, and backend retry.
- [ ] Backend retry obtains a fresh challenge and rejects stale callbacks.
- [ ] COOP changes, if any, are justified by captured headers and reproducible browser evidence.
- [ ] PR #24 authorization and contract tests continue to pass.
- [ ] Focused and full relevant test/build checks pass.
- [ ] Documentation includes deployment verification and rollback steps.
- [ ] No production changes were made by the local CLI task.
- [ ] Final report lists changed files, root-cause evidence, tests/commands, remaining risks, commit SHA, and whether a follow-up PR is needed.

## 11. Required OpenCode final report

When finished, report in this exact structure:

1. **Checkout:** repository, branch, base/head commit, working-tree status.
2. **Issue #25 diagnosis:** confirmed cause or explicitly unconfirmed; cite sanitized evidence only.
3. **Changes:** each file and the reason it changed.
4. **Security review:** token/cookie/nonce/logging handling and PR #24 invariants preserved.
5. **Tests:** exact commands, pass/fail counts, and any skipped checks with reasons.
6. **Production verification still required:** PythonAnywhere worker facts, live sign-in/session checks, and header checks not available locally.
7. **Git result:** commit SHA and branch; do not merge or deploy.
8. **Residual risks:** concise, evidence-based list.

If production worker evidence is unavailable, stop short of claiming the incident is fixed. A local green test suite is necessary but not sufficient for closing Issue #25.
