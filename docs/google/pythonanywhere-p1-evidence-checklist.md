# PythonAnywhere P1 — worker evidence checklist

**Purpose:** Capture the deployed web worker runtime and request-correlated failure evidence for Issue #25. Evidence-only; this procedure does not authorize configuration changes, package installation, database writes, application reloads, or deployment.

## Access and safety

- The operator must have authorized access to the PythonAnywhere account and application's Web tab.
- Never paste passwords, API keys, OAuth client secrets, .env contents, ID tokens, cookies, nonce values, authorization headers, or complete environment dumps into this issue.
- Do not add a public diagnostic endpoint or expose process/environment details over HTTP.
- Do not reload the web app until evidence is captured and a separate change is approved.
- Record timestamps with timezone. Redact email addresses, user IDs, IP addresses where unnecessary, and all authentication material.

## P1-A — Web-tab configuration snapshot

From PythonAnywhere Web tab, record these non-secret fields:

| Field | Evidence |
|---|---|
| Production web app domain | Confirm the PythonAnywhere host |
| Application type | WSGI/ASGI and configured framework/runtime |
| Python version | Exact configured version |
| Virtualenv | Configured path (redact private path components if needed) |
| Code/source directory | Configured source path and repository/branch if visible |
| Entry point | WSGI/ASGI module/file and callable or startup command |
| Working directory | Configured path |
| Error log | Exact path shown by Web tab |
| Server log | Exact path shown by Web tab |
| Access log | Exact path shown by Web tab |
| Last reload | Timestamp/operator if shown |
| Deployed revision | Git commit SHA from deployed checkout, if known |

Capture a screenshot with account identifiers and unrelated application details redacted. Never capture the .env editor or secret values.

## P1-B — Request-correlated worker failure

1. Use the production login flow once with an authorized test account; note local timestamp and timezone.
2. In browser Network tools, select the failing POST /api/v1/auth/google request.
3. Record status, duration, response X-Request-ID (if the P0 build is deployed), and whether the challenge cookie was sent. Record cookie presence only, never its value.
4. Search the actual error log path shown in the Web tab for the timestamp and exact request ID. If P0 is not deployed, search by timestamp and sanitized event fields only.
5. Provide the relevant traceback/event with secrets, tokens, cookies, nonces, email addresses, authorization headers, and raw request bodies removed. Preserve exception class, stack frame file/line, and sanitized reason code.
6. If no matching entry exists, record that result and the exact log path/time window searched. Do not infer no exception occurred until the correct worker log and time window are confirmed.

## P1-C — Worker runtime identity

The Web-tab configuration is authoritative for configured runtime. If worker-side diagnostics can be obtained through an existing authorized maintenance channel, record only:

- sys.executable and Python version
- sys.prefix / virtualenv identity
- PyJWT and cryptography versions
- application source path and deployed Git revision
- application entry point
- presence (not values) of relevant proxy/custom-CA variables
- configured database path, redacted as appropriate
- JWKS retrieval outcome, elapsed milliseconds, and exception class/sanitized reason code

Do not add a public endpoint solely for this purpose. Do not print os.environ, settings objects, connection strings, or secret values. CLI output is useful for comparison but is not a substitute for worker evidence.

## P1-D — Evidence packet template

Paste a sanitized summary into Issue #25:

```text
P1 evidence
Captured at (timezone):
Operator:
Production app/domain:
Application type:
Python version:
Virtualenv configured (yes/no; path redacted):
Source directory:
Entry point:
Deployed revision:
Web-tab last reload:
Actual error-log path:
Credential POST timestamp:
HTTP status:
Response X-Request-ID (if present):
Challenge cookie sent (yes/no; value omitted):
Matching worker log found (yes/no):
Exception class:
Sanitized reason code:
Relevant traceback frames (redacted):
Worker runtime identity evidence:
JWKS worker result/duration:
Differences vs CLI:
Evidence links/attachments:
Outstanding access or evidence gaps:
```

## P1 exit gate

P1 is complete only when Web-tab runtime configuration, deployed revision (or explicit unknown), actual error-log path, and a sanitized worker event/traceback correlated to a failed credential request are recorded—or the operator documents exactly which evidence is unavailable and why. P1 enables P2 comparison; it does not itself authorize a production fix.

## Next phase

Use captured worker evidence to compare the actual worker with CLI in P2. Implement P3 only after a concrete worker-side discrepancy or failing stage is demonstrated.
