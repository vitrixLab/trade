"""Authentication and authorization helpers.

Research-only posture: bearer JWT placeholder. Replace with your provider.
"""

from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import JWTError, jwt

from app.core.config import settings

bearer_scheme = HTTPBearer(auto_error=False)

# Route-level x-authorization metadata is declared beside each endpoint so
# generated OpenAPI documents the access contract with the operation.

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
