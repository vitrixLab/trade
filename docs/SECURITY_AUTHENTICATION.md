# Authentication and authorization policy

**Status:** Current implementation notes and required hardening  
**Scope:** FastAPI backend authentication, development access, and research endpoints

## Security invariants

- Production and staging requests must authenticate; no environment flag may grant anonymous researcher access there.
- Debugging convenience must be an explicit opt-in, defaulting off, and must never be enabled on an internet-facing deployment.
- A valid bearer token is not sufficient by itself for workspace operations: the caller must also have the required active workspace membership and role.
- Research endpoints are read-only and do not authorize broker order placement or modification.
- Secrets belong in environment variables or a secret manager, never in source control.

## Current development behavior

At the reviewed PR #24 revision, `get_current_user` grants a synthetic researcher identity when all three conditions hold:

1. `ENVIRONMENT=development`
2. `DEBUG=true`
3. The request has no bearer credential

This behavior is implemented in `backend/app/core/security.py`. The settings model currently has no dedicated `ENABLE_DEV_AUTH` setting. Consequently, `ENVIRONMENT` and `DEBUG` together are the effective switch; a deployment misconfigured as development with debug enabled can expose researcher endpoints without authentication.

**Operational mitigation until the code is hardened:** use `ENVIRONMENT=production` and `DEBUG=false` on every deployed host. Do not expose a development/debug instance to a public network. Do not treat the current development bypass as a supported deployment authentication method.

## Required hardening

Before enabling this convenience in any shared environment:

1. Add `ENABLE_DEV_AUTH: bool = False` to backend settings and the environment example.
2. Permit the anonymous researcher identity only when `ENABLE_DEV_AUTH=true`, `ENVIRONMENT=development`, and `DEBUG=true` simultaneously.
3. Reject or ignore the flag in staging and production; production configuration validation should fail if it is enabled.
4. Remove the unused `dev-user` role allowance unless a real token issuer intentionally uses that role.
5. Add tests for the flag absent/false/true across development, staging, and production. In particular, development + debug without the opt-in must return 401, and staging/production must return 401 even if the flag is true.
6. Keep the existing OpenAPI authorization-matrix test so route additions cannot silently bypass the documented policy.

## Research endpoint access

The authorization inventory lives beside the dependencies in `backend/app/core/security.py` as `ENDPOINT_AUTH_MATRIX`. The test `backend/tests/test_endpoint_auth_matrix.py` compares the inventory with FastAPI's generated OpenAPI operations and verifies that research bearer endpoints reject a viewer role.

The research bearer role set is currently `researcher`, `admin`, and the legacy `dev-user` allowance. Keep this inventory synchronized with actual dependencies; it is documentation, not an enforcement mechanism.

## Deployment checklist

- [ ] `ENVIRONMENT=production`
- [ ] `DEBUG=false`
- [ ] Strong private `SECRET_KEY` configured outside source control
- [ ] Exact HTTPS frontend origin configured
- [ ] No public deployment uses anonymous development authentication
- [ ] Authentication and role tests pass
- [ ] Workspace membership and role checks remain enforced
