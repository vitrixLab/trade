# Temporary QA v2 sign-in

## Online eye test

The protected Vercel branch preview offers a sample view on `/login`.
First enter the preview through Vercel Authentication. In **QA test account**,
enter `admin` in both fields. The browser checks the public example locally.
It sends an empty request to `/api/qa-demo` to select the sample view.
The display cookie cannot authenticate to the backend.

- Keep Vercel Authentication enabled. Set only `QA_DEMO_UNTIL` for the
  `qa/fe-localhost-eye-test-v2` branch in the Preview environment. Use a
  future UTC timestamp in `YYYY-MM-DDTHH:mm:ssZ` format and deploy the branch.
- Open the stable branch hostname shown in the Vercel build log. Production,
  other branches, custom domains and individual deployment hostnames stay off.
- Verify the sample portfolio, transaction estimate and review demo. Sign
  out on the account page and check a second tab. A new request at or after
  the deadline must return 404 from `/api/qa-demo`, including with an old cookie.
- To end the window early, remove the branch deadline and redeploy. Keep
  protection on for older deployments. The original deadline still applies
  to their settings.

This flow has a separate demo role. It creates no account, workspace membership,
publishing entitlement or paid AI access. Google and closed beta keep their
normal account flows. Never enter real credentials into the QA form.

Trace `QA-V2-ONLINE-DEMO` · [QA v2 preflight #139](https://github.com/vitrixLab/trade/pull/139).
Tests live in [the preview suite](../frontend/qa-v2/online-demo.spec.ts)
and [the configuration suite](../frontend/backend-origin.test.mjs).

## Disposable QA API for shared workspace tests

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
