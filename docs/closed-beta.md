# Closed beta sign-in

The login page offers Google and an optional single-tester invite independently.
The invite signs in as a regular user with a separate workspace. Everyone with
the same code shares that identity. Use synthetic data and give it to one person.
Enabling the invite leaves existing Google access unchanged. For an invite-only
site, restrict the deployment to testers as well.

On the backend, set AUTH_FRONTEND_ORIGIN to the exact HTTPS frontend origin
without a trailing slash. Set GOOGLE_CLIENT_ID to the web client ID registered
for that origin. Keep LOCAL_TEST_ADMIN_PASSWORD unset outside local development.

Run this once in a private console for each new tester.

```sh
python -c "import hashlib,secrets; c=secrets.token_urlsafe(32); print('Private code',c); print('BETA_INVITE_SHA256='+hashlib.sha256(c.encode()).hexdigest())"
```

Save only the BETA_INVITE_SHA256 line in the backend environment. Reload the
backend and deploy the matching frontend. Share the private code separately
from the /login link. Never place it in a URL, issue, or build variable.

Remove the digest or replace it and reload all backend workers to revoke
access on the next authenticated request. A new code creates a new workspace.
Previous data remains in the database. Never reuse an old code.

When the beta API only serves test fixtures, set MARKET_BACKEND_ORIGIN on the
frontend to the separate market API origin and restart the frontend. The
collection uses BACKEND_ORIGIN by default. One-minute P&L needs two valid
observations about a minute apart. Missing comparisons leave cards neutral.
