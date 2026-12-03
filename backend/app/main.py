"""FastAPI application entry point for Recipe Book."""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.routes.auth import router as auth_router
from app.services.auth import init_firebase_admin


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Initialize Firebase Admin safely on startup without crashing when unconfigured."""
    init_firebase_admin()
    yield


app = FastAPI(
    title="Recipe Book API",
    description="Backend API for Recipe Book (3D recipes, RAG tutor, YouTube lookup).",
    version="0.1.0",
    lifespan=lifespan,
)

# Restrict CORS strictly to configured frontend origins (defaults to http://localhost:5173)
# and explicitly permit Authorization + Content-Type headers for Bearer token checks.
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)

app.include_router(auth_router)


@app.get("/health", tags=["system"])
async def health_check() -> dict[str, str]:
    """Simple readiness probe used by the frontend Entrance check and hosting."""
    return {"status": "ok"}
