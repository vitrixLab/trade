# Google sign-in setup

The production sign-in implementation uses Google Identity Services (GIS) **ID tokens**. It is not an OAuth authorization-code redirect flow.

## Configuration

Set these variables in the backend deployment environment. The Google OAuth Web Client ID must match the client configured in Google Cloud Console. This ID-token flow does not use the OAuth client's `client_secret` or a Google API key.

### Development

```dotenv
GOOGLE_CLIENT_ID=your-google-oauth-web-client-id
AUTH_FRONTEND_ORIGIN=http://localhost:3000
CORS_ORIGINS=["http://localhost:3000"]
```

### Production

```dotenv
GOOGLE_CLIENT_ID=your-google-oauth-web-client-id
AUTH_FRONTEND_ORIGIN=https://trade-coral-ten.vercel.app
CORS_ORIGINS=["https://trade-coral-ten.vercel.app"]
```

`AUTH_FRONTEND_ORIGIN` must be the exact canonical frontend origin for that deployment. Keep development and production environments separate. Never use wildcard origins with credentialed CORS.

In Google Cloud Console:

1. Create or select an OAuth 2.0 Client ID of type **Web application**.
2. Add the development and production frontend origins under **Authorized JavaScript origins**.
3. Copy the matching `client_id` into each backend environment's `GOOGLE_CLIENT_ID`.
4. Do not expose or commit the OAuth credentials JSON or client secret.

## Existing production sign-in flow

1. The frontend requests a one-time nonce challenge from `POST /api/v1/auth/google/challenge`.
2. Google Identity Services returns a signed Google ID credential.
3. The frontend posts that credential to `POST /api/v1/auth/google`.
4. The backend validates the signature, issuer, audience, expiry, nonce, and verified email, then issues the application's HttpOnly session cookie.
5. The account flow supports first-time workspace setup and subsequent session restoration.

The backend performs token verification and session creation. The browser does not store a Google refresh token or client secret.

**Do not replace this flow or change the request contract of `POST /api/v1/auth/google` as part of the callback-page work.** That endpoint currently accepts a Google ID token, not an authorization code.

## Experimental redirect callback page (not authentication)

`/login/callback` is a frontend-only prototype that displays the presence of an OAuth authorization response or a provider error. It does not initiate an OAuth request, validate the returned `state`, perform a code exchange, validate tokens, or create an application session. A displayed authorization code is **not** proof that the user is authenticated.

This prototype does not require a production redirect URI or a `GOOGLE_CLIENT_SECRET`. Do not change production Google Cloud Console redirect settings or backend secrets based solely on this page.

A future authorization-code implementation must be separately designed and reviewed. At minimum it needs a backend-owned, session-bound, single-use OAuth state; PKCE; a server-side code exchange with strict redirect-URI and client validation; token/claim validation; replay and expiry protection; and issuance through the existing application session mechanism. It must use a distinct backend contract rather than sending an authorization code to the existing ID-token endpoint.

## Verification

Run the frontend lint, production build, and Playwright account/callback tests. The callback tests verify display behavior only; they do not establish that an OAuth redirect flow is implemented or secure.
