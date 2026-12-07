# Authentication and authorization policy

## Security invariants

- Research endpoints in production and staging require a signed bearer token with a research role.
- Debugging convenience must be an explicit opt-in, defaulting off, and must never be enabled on an internet-facing deployment.
- Private workspace operations use an account session and check active membership and the role required by the operation.
- Research access permits analysis and submission of plans for human review. Broker order placement and modification are outside its scope.
- Secrets belong in environment variables or a secret manager, never in source control.

## Current development behavior

`ENABLE_DEV_AUTH` defaults to `false`. With that default, a request to a research endpoint without a bearer credential receives HTTP 401 even in debug mode.

For a backend running on a developer's own machine, enable the synthetic researcher by setting `ENVIRONMENT=development`, `DEBUG=true`, and `ENABLE_DEV_AUTH=true` together. The request must also arrive without a bearer credential and with an ASGI client address of `127.0.0.1` or `::1`. That identity has subject `dev-user` and role `researcher`.

Use this mode only on a loopback listener accessed directly. A reverse proxy can affect the client address the application sees. Settings validation rejects `ENABLE_DEV_AUTH=true` in every environment other than `development`.

## Research endpoint access

The authorization inventory lives beside the dependencies in `backend/app/core/security.py` as `ENDPOINT_AUTH_MATRIX`. The test `backend/tests/test_endpoint_auth_matrix.py` compares the inventory with FastAPI's generated OpenAPI operations and verifies that research bearer endpoints reject a viewer role.

The bearer dependency accepts the `researcher`, `admin`, and legacy `dev-user` roles on a valid signed token. The legacy role remains available for existing token issuers independently of `ENABLE_DEV_AUTH`.

## Deployment checklist

- [ ] `ENVIRONMENT=production`
- [ ] `DEBUG=false`
- [ ] `ENABLE_DEV_AUTH=false`
- [ ] Strong private `SECRET_KEY` configured outside source control
- [ ] Exact HTTPS frontend origin configured
- [ ] No public deployment uses anonymous development authentication
- [ ] Authentication and role tests pass
- [ ] Workspace membership and role checks remain enforced
