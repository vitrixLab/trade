# Personal research pilot

Private research requires a completed account with a current individual grant.
The primary account service returns the immutable account UUID as `user_id` in
the authenticated session. The server selects one credential for that UUID.
An email change does not transfer reports. Display names never establish ownership.

## Configuration for an approved rollout

1. Validate the account and AI services together on an isolated copy first.
   The account service must provide the UUID and the AI service must support
   the three personal operations under `/api/v1/ai/paper/`.

   On the primary service, use the candidate backend and the verified
   account database settings. Rehearse on a restored copy before changing
   live storage. Run `python -m app.grants prepare` to check for the grant
   table. A missing table can be added with `python -m app.grants prepare --apply`.
   This operation only creates `app_grants`. It never grants access. Check
   twice for a ready result, compare existing rows and test restoring the
   backup. The broader site initializer can also migrate unrelated plan data.

   Use `python -m app.grants preview` for aggregate counts. For each
   owner-approved individual, privately verify the existing account UUID,
   and grant type. For individual demo testers use
   `python -m app.grants grant --kind demo` without an expiry. Repeat with
   `--apply` after checking the preview. Archive access manually with
   `python -m app.grants revoke --apply`. This preserves account history.
   Login sessions and bot credentials still expire. Shared sample logins
   cannot receive individual grants. For paid or invited access specify
   a UTC expiry. Preview with
   `python -m app.grants grant --kind KIND --until ISO_TIMESTAMP_WITH_OFFSET`
   before repeating with `--apply`. The ID prompt is hidden. Use
   `python -m app.grants inspect` to verify active and denied controls.
   Do not reinstate expired or revoked grants without explicit approval.
   Keep the previous release serving until those checks pass.
2. Set `PAPER_GRANT_ORIGIN` on the AI service to the exact primary HTTPS
   origin with no trailing slash. Local development may use loopback HTTP.
   Set the same independent, randomly generated `PAPER_GRANT_SECRET` on
   both services. Use at least 32 printable ASCII characters with high
   entropy. Keep it separate from JWT signing keys and frontend settings.
   The AI service posts the signed owner ID to the primary service at
   `/api/v1/auth/internal/paper-access` for each personal operation and
   again before saving provider results. It refuses access if verification
   fails. Missing configuration or an outage blocks private bot operations.

   If the AI worker requires a proxy, set `PAPER_GRANT_PROXY` to its trusted
   HTTP or HTTPS proxy origin with an explicit port. Leave the variable
   unset for a direct connection. Proxy URLs cannot include credentials.
   Only HTTPS destinations can use this proxy. Verification ignores ambient
   proxy variables, refuses redirects and never retries a failed proxy
   request directly. Check the actual worker with an approved active account
   and an inactive control using read-only history requests. Expect 200 and
   403 respectively. A 503 means verification is unavailable. Do not log
   headers or response bodies. A console check alone cannot verify worker
   routing.
3. For each approved account, use the trusted AI signing environment to issue
   a separate short-lived JWT with role `paper_bot`, a nonempty `sub` naming
   the service actor, a canonical UUID string `owner_id` equal to the verified
   account ID, and an integer `exp` in Unix seconds. Keep the signing secret
   on the AI service. The AI API verifies the signature, expiry, role and
   owner against the frontend server's `X-Paper-Owner` header.
4. Configure server-only `PAPER_PILOT_TOKENS` as a JSON object mapping each
   authorized account UUID to its distinct signed token. Use the deployment
   secret manager. Do not log the map or include it in browser configuration.
   Keep `BACKEND_ORIGIN` pointed at the account service and `AI_BACKEND_ORIGIN`
   at the AI service. Missing mappings disable private research. The former
   email and shared-token settings are ignored.
5. Verify two accounts, disabled access, session rotation, cache reuse,
   pagination, and public quote and demo behavior. Revoking the individual
   grant blocks new personal operations even with an unexpired bot token.
   An already-started provider request may incur a charge. The final check
   and database write are separate operations across services. Removing a
   frontend mapping alone does not revoke a bearer. Restoring a grant can
   restore access for an unexpired token. Retire old credentials before rollout.

Workspace invitations can no longer be issued or accepted. Outstanding links
return 404. Existing memberships and audit rows remain intact. Individual
invited and paid grants are independent of workspace invitations.

## Data boundaries

Personal memo and mock-trade records use separate kinds in the existing
research table. For these kinds, `submitted_by` holds the owner UUID and
the stored generation metadata records the service actor. Changing bot
credentials preserves the owner's history. No automatic reassignment of
legacy researcher records occurs. Keep those records separate until their
ownership is verified. The original researcher endpoints still serve
authorized researcher clients in their original namespace.

Market analyses saved in this browser tab are encrypted per sign-in session.
Signing out clears the private browser cache. Reopening a saved analysis
checks current access. A new analysis may consume provider credits.
The BTC/USD simulation uses the personal server history when enabled.
The public demo stays separate.

## Local checks

After a production build, run `node tests/paper-bff.mjs --browser` from
the frontend directory with Chromium available and ports 18730 through 18732 free.
The test uses synthetic identities, loopback services and intercepted quotes.
Run the backend unit suite as well to check signed bot credentials and
database ownership.
