"""Firebase Admin authentication service and FastAPI route dependencies."""

import logging
from pathlib import Path
from typing import Any

import firebase_admin
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from firebase_admin import auth as firebase_auth
from firebase_admin import credentials

from app.core.config import settings

logger = logging.getLogger("recipe_book.auth")

# auto_error=False lets our dependencies craft clean, consistent 401/None responses
_bearer_scheme = HTTPBearer(auto_error=False)


def init_firebase_admin() -> bool:
    """
    Initialize Firebase Admin SDK once using FIREBASE_SERVICE_ACCOUNT_PATH.

    Never crashes the application when the setting or file is missing; logs a
    clear warning instead. Never logs service account contents or tokens.
    """
    if firebase_admin._apps:
        return True

    sa_path_str = settings.firebase_service_account_path
    if not sa_path_str:
        logger.warning(
            "Firebase Admin is not configured (FIREBASE_SERVICE_ACCOUNT_PATH is empty). "
            "Protected routes will reject verified token checks until configured."
        )
        return False

    sa_path = Path(sa_path_str)
    if not sa_path.is_file():
        logger.warning(
            "Firebase service account file not found at '%s'. "
            "Protected routes will not accept tokens until the file is added.",
            sa_path.name,
        )
        return False

    try:
        cred = credentials.Certificate(str(sa_path))
        firebase_admin.initialize_app(cred)
        logger.info("Firebase Admin SDK initialized successfully.")
        return True
    except Exception:
        # Log only a high-level warning so private keys or JSON contents are never exposed
        logger.warning(
            "Failed to initialize Firebase Admin SDK from the configured file. "
            "Check that it is a valid Firebase service account JSON file."
        )
        return False


def is_admin_email(email: str | None) -> bool:
    """Return True if the given email matches ADMIN_EMAILS (case-insensitive)."""
    normalized = (email or "").strip().lower()
    if not normalized:
        return False
    return normalized in settings.admin_emails


def _verify_token_string(token: str) -> dict[str, str]:
    """Verify a raw Firebase ID token string and return {uid, email, name}."""
    if not init_firebase_admin():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=(
                "Backend authentication is not configured yet. "
                "Add FIREBASE_SERVICE_ACCOUNT_PATH in backend/.env."
            ),
        )

    try:
        decoded = firebase_auth.verify_id_token(token)
    except firebase_auth.ExpiredIdTokenError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Your session has expired. Please log in again.",
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc
    except firebase_auth.RevokedIdTokenError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Your session is no longer active. Please log in again.",
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc
    except firebase_auth.UserDisabledError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="This account has been disabled.",
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc
    except (firebase_auth.InvalidIdTokenError, ValueError) as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication token. Please log in again.",
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc
    except firebase_auth.CertificateFetchError as exc:
        logger.warning("Could not fetch Google public certificates to verify token.")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to verify login right now. Please try again in a moment.",
        ) from exc
    except Exception as exc:
        logger.warning("Unexpected error while verifying Firebase token.")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication could not be verified. Please log in again.",
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc

    uid = str(decoded.get("uid") or "").strip()
    email = str(decoded.get("email") or "").strip()
    name = str(decoded.get("name") or "").strip()

    if not uid:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication token: missing user identifier.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    return {
        "uid": uid,
        "email": email,
        "name": name,
    }


async def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer_scheme),
) -> dict[str, str]:
    """
    FastAPI dependency that requires a valid Firebase Bearer ID token.

    Returns {uid, email, name} or raises HTTP 401 when missing/invalid/expired.
    """
    if (
        credentials is None
        or credentials.scheme.lower() != "bearer"
        or not credentials.credentials.strip()
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required. Please log in.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    return _verify_token_string(credentials.credentials.strip())


async def get_optional_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer_scheme),
) -> dict[str, str] | None:
    """
    FastAPI dependency for routes shared by guests and signed-in users.

    Returns None when no Bearer token is provided; verifies normally when present.
    """
    if credentials is None or not credentials.credentials.strip():
        return None
    if credentials.scheme.lower() != "bearer":
        return None

    return _verify_token_string(credentials.credentials.strip())


async def require_admin(
    user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    """
    FastAPI dependency restricting access to emails listed in ADMIN_EMAILS.

    Raises HTTP 403 when the signed-in user is not an admin.
    """
    if not is_admin_email(user.get("email")):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required for this action.",
        )

    return user
