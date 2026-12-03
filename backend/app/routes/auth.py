"""Authentication verification routes for Recipe Book API."""

from fastapi import APIRouter, Depends
from pydantic import BaseModel

from app.services.auth import get_current_user, is_admin_email, require_admin

router = APIRouter(tags=["auth"])


class MeResponse(BaseModel):
    """Signed-in user identity returned from verified Firebase ID token claims."""

    uid: str
    email: str
    name: str
    is_admin: bool


class AdminPingResponse(BaseModel):
    """Simple confirmation payload for admin verification checks."""

    ok: bool


@router.get("/me", response_model=MeResponse)
async def read_current_user(user: dict[str, str] = Depends(get_current_user)) -> MeResponse:
    """Return the verified user's Firebase UID, email, name, and admin flag."""
    return MeResponse(
        uid=user["uid"],
        email=user["email"],
        name=user["name"],
        is_admin=is_admin_email(user["email"]),
    )


@router.get("/admin/ping", response_model=AdminPingResponse)
async def admin_ping(_admin: dict[str, str] = Depends(require_admin)) -> AdminPingResponse:
    """Admin-only diagnostic endpoint for verifying ADMIN_EMAILS authorization."""
    return AdminPingResponse(ok=True)
