"""Environment-driven settings loader for Recipe Book backend."""

import os
from pathlib import Path
from dotenv import load_dotenv
from pydantic import BaseModel

# Load backend/.env if present (silently skipped if absent)
BASE_DIR = Path(__file__).resolve().parents[2]
load_dotenv(BASE_DIR / ".env")


def _parse_csv_env(name: str, default: list[str] | None = None) -> list[str]:
    """Split a comma-separated env variable into trimmed non-empty strings."""
    raw = os.getenv(name, "").strip()
    if not raw:
        return list(default) if default is not None else []
    return [item.strip() for item in raw.split(",") if item.strip()]


def _resolve_backend_path(raw_path: str) -> str:
    """Resolve a path relative to backend/ if not already absolute."""
    cleaned = raw_path.strip()
    if not cleaned:
        return ""
    candidate = Path(cleaned)
    if not candidate.is_absolute():
        candidate = (BASE_DIR / candidate).resolve()
    return str(candidate)


class Settings(BaseModel):
    """Application settings loaded from environment variables with safe defaults."""

    gemini_api_key: str = ""
    youtube_api_key: str = ""
    supabase_url: str = ""
    supabase_service_key: str = ""
    firebase_service_account_path: str = ""
    allowed_origins: list[str] = ["http://localhost:5173"]
    admin_emails: list[str] = []


def load_settings() -> Settings:
    """Create a Settings instance from the current environment."""
    raw_sa_path = os.getenv("FIREBASE_SERVICE_ACCOUNT_PATH", "").strip()
    if not raw_sa_path:
        # Support FIREBASE_SERVICE_ACCOUNT if used as a file path from docs/REQUIREMENTS.md
        fallback_sa = os.getenv("FIREBASE_SERVICE_ACCOUNT", "").strip()
        if fallback_sa and not fallback_sa.startswith("{"):
            raw_sa_path = fallback_sa

    return Settings(
        gemini_api_key=os.getenv("GEMINI_API_KEY", "").strip(),
        youtube_api_key=os.getenv("YOUTUBE_API_KEY", "").strip(),
        supabase_url=os.getenv("SUPABASE_URL", "").strip(),
        supabase_service_key=os.getenv("SUPABASE_SERVICE_KEY", "").strip(),
        firebase_service_account_path=_resolve_backend_path(raw_sa_path),
        allowed_origins=_parse_csv_env(
            "ALLOWED_ORIGINS", default=["http://localhost:5173"]
        ),
        admin_emails=[email.lower() for email in _parse_csv_env("ADMIN_EMAILS")],
    )


settings = load_settings()
