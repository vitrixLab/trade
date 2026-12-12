"""Authentication and authorization helpers.

Research-only posture: bearer JWT placeholder. Replace with your provider.
"""

from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import JWTError, jwt

from app.core.config import settings

bearer_scheme = HTTPBearer(auto_error=False)

# Documentation only. Route handlers and their dependencies enforce access.
# This inventory covers OpenAPI operations and the hidden local test-admin login.
# FastAPI serves the schema and interactive documentation separately.
# All /auth and /workspaces POSTs also require the configured frontend Origin.
# Workspace roles below require a session and active membership in that workspace.
# The synthetic researcher requires explicit opt-in, DEBUG, and a loopback client.
RESEARCH_BEARER_ACCESS = "bearer JWT with researcher, admin or dev-user role"
ENDPOINT_AUTH_MATRIX: dict[str, str] = {
    "GET /healthz": "public",
    "GET /api/v1/health": "public",
    "GET /api/v1/market/collection": "public",
    "GET /api/v1/auth/methods": "public",
    "GET /api/v1/auth/session": "active session",
    "POST /api/v1/auth/google/challenge": "public when Google sign-in is configured",
    "POST /api/v1/auth/google": "verified Google ID token and matching one-time challenge cookie",
    "POST /api/v1/auth/onboarding": "active session",
    "POST /api/v1/auth/logout": "public, clears any supplied session",
    "POST /api/v1/auth/test-admin": "opt-in development login on loopback with configured credentials",
    "POST /api/v1/workspaces/{workspace_id}/pair-runs": "workspace owner or analyst with pair grant",
    "GET /api/v1/workspaces/{workspace_id}/pair-runs/{job_id}": "active submitter with pair grant",
    "GET /api/v1/workspaces/{workspace_id}/pair-runs/{job_id}/evidence": "active submitter with pair export grant",
    "GET /api/v1/workspaces/{workspace_id}/plans": "active workspace member",
    "GET /api/v1/workspaces/{workspace_id}/plans/{plan_id}": "active workspace member",
    "POST /api/v1/workspaces/{workspace_id}/evidence": "workspace owner or analyst",
    "POST /api/v1/workspaces/{workspace_id}/plans": "workspace owner or analyst",
    "POST /api/v1/workspaces/{workspace_id}/plans/{plan_id}/decisions": "workspace reviewer other than the submitter",
    "POST /api/v1/workspaces/{workspace_id}/invitations": "workspace owner",
    "POST /api/v1/workspaces/{workspace_id}/invitations/{token}/accept": (
        "active session for the invited email and a valid unused invitation for this workspace"
    ),
    "GET /api/v1/orders": RESEARCH_BEARER_ACCESS,
    "GET /api/v1/positions": RESEARCH_BEARER_ACCESS,
    "GET /api/v1/transactions": RESEARCH_BEARER_ACCESS,
    "POST /api/v1/transaction-plans": RESEARCH_BEARER_ACCESS,
    "POST /api/v1/ai/chat": RESEARCH_BEARER_ACCESS,
    "POST /api/v1/ai/research": RESEARCH_BEARER_ACCESS,
    "POST /api/v1/ai/signal": RESEARCH_BEARER_ACCESS,
    "POST /api/v1/ai/summarize": RESEARCH_BEARER_ACCESS,
}


async def get_current_user(
    request: Request,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
):
    """Validate bearer token; anonymous researcher access is local-only and opt-in."""
    # Trust the ASGI peer address, not spoofable forwarding headers.
    peer = request.client.host if request.client else None
    if (settings.ENABLE_DEV_AUTH and settings.ENVIRONMENT == "development"
            and settings.DEBUG and peer in {"127.0.0.1", "::1"}
            and credentials is None):
        return {"sub": "dev-user", "role": "researcher"}

    if credentials is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
            headers={"WWW-Authenticate": "Bearer"},
        )

    try:
        return jwt.decode(
            credentials.credentials,
            settings.SECRET_KEY,
            algorithms=[settings.ALGORITHM],
        )
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )


def require_researcher(user: dict = Depends(get_current_user)):
    """Ensure the caller has researcher-level access."""
    if user.get("role") not in ("researcher", "admin", "dev-user"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Insufficient permissions",
        )
    return user
