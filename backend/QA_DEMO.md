# Temporary QA v2 sign-in

Use a separate QA service with no production secrets, data mounts or .env file.
Restrict the frontend and API to demo participants via a private network or
access gateway. Anyone who knows admin/admin can share this workspace.
Use sample data only.

1. Set AUTH_FRONTEND_ORIGIN to the exact HTTPS QA frontend origin without
   a trailing slash. Register it as an authorized JavaScript origin for the
   Google web client and set GOOGLE_CLIENT_ID on the API.
2. Set QA_DEMO_PASSWORD to admin in the disposable service environment.
   Set QA_DEMO_UNTIL to the agreed ISO 8601 deadline including +08:00 for Taipei.
3. From backend run python qa_demo.py. Proxy the private HTTPS QA API to
   127.0.0.1:18530 with upstream Host 127.0.0.1 and preserve Origin.
   Set BACKEND_ORIGIN to that HTTPS QA API origin before building the QA frontend.
4. Verify both sign-in options on /account. Google users get separate accounts.
   All workspaces disappear on restart. The deadline disables the shared
   account and its sessions. Google remains available while the service runs.
5. After the demo stop the service, remove the temporary environment and
   restore the previous QA deployment. Remove the temporary Google origin.

Run python tests/qa_demo_smoke.py from backend to check the disposable service.
