"""Application configuration loaded from environment variables."""

from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path
from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BACKEND_DIR / ".env")


def _parse_cors_origins(raw: str) -> list[str]:
    origins = [item.strip().rstrip("/") for item in raw.split(",") if item.strip()]
    return origins or ["http://localhost:5173", "http://127.0.0.1:5173"]


def _normalize_database_url(raw_url: str) -> str:
    """Normalize PostgreSQL URLs to SQLAlchemy's psycopg v3 driver."""
    url = raw_url.strip()
    if not url:
        return f"sqlite:///{(BACKEND_DIR / 'promptly.db').as_posix()}"
    if url.startswith("postgres://"):
        return "postgresql+psycopg://" + url[len("postgres://") :]
    if url.startswith("postgresql://") and not url.startswith("postgresql+"):
        return "postgresql+psycopg://" + url[len("postgresql://") :]
    return url


def _parse_bool(raw: str, default: bool = False) -> bool:
    if raw is None:
        return default
    return raw.strip().lower() in ("1", "true", "yes", "on")


@dataclass(frozen=True)
class Settings:
    app_name: str = "Promptly API"
    app_version: str = "1.0.0"
    environment: str = "development"
    debug: bool = False
    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.5-flash-lite"
    database_url: str = f"sqlite:///{(BACKEND_DIR / 'promptly.db').as_posix()}"
    cors_origins: tuple[str, ...] = ("http://localhost:5173", "http://127.0.0.1:5173")
    max_request_size: int = 2097152

    @property
    def is_production(self) -> bool:
        return self.environment.lower() == "production"

    @property
    def ai_configured(self) -> bool:
        return bool(self.gemini_api_key and len(self.gemini_api_key) >= 10)

    @property
    def db_dialect(self) -> str:
        if self.database_url.startswith("sqlite"):
            return "sqlite"
        if self.database_url.startswith("postgresql"):
            return "postgresql"
        return "other"


def get_settings() -> Settings:
    """Return fresh settings snapshot so env changes in tests take effect."""
    load_dotenv(BACKEND_DIR / ".env", override=False)
    environment = os.getenv("ENVIRONMENT", "development").strip().lower() or "development"
    is_prod = environment == "production"
    debug = False if is_prod else _parse_bool(os.getenv("DEBUG", "false"), default=False)
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    model = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite").strip() or "gemini-3.5-flash-lite"
    db_url = _normalize_database_url(os.getenv("DATABASE_URL", ""))
    cors = tuple(
        _parse_cors_origins(os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"))
    )
    max_size = int(os.getenv("MAX_REQUEST_SIZE", "2097152"))
    return Settings(
        environment=environment,
        debug=debug,
        gemini_api_key=api_key,
        gemini_model=model,
        database_url=db_url,
        cors_origins=cors,
        max_request_size=max_size,
    )


settings = get_settings()
