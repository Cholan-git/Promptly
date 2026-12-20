"""Application configuration loaded from environment variables."""

from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path
from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BACKEND_DIR / ".env")


def _parse_cors_origins(raw: str) -> list[str]:
    origins = [item.strip() for item in raw.split(",") if item.strip()]
    return origins or ["http://localhost:5173", "http://127.0.0.1:5173"]


@dataclass(frozen=True)
class Settings:
    app_name: str = "Promptly API"
    app_version: str = "1.0.0"
    gemini_api_key: str = os.getenv("GEMINI_API_KEY", "").strip()
    gemini_model: str = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite").strip() or "gemini-3.5-flash-lite"
    database_url: str = os.getenv("DATABASE_URL", f"sqlite:///{(BACKEND_DIR / 'promptly.db').as_posix()}")
    cors_origins: tuple[str, ...] = tuple(
        _parse_cors_origins(os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"))
    )
    max_request_size: int = int(os.getenv("MAX_REQUEST_SIZE", "2097152"))

    @property
    def ai_configured(self) -> bool:
        return bool(self.gemini_api_key and len(self.gemini_api_key) >= 10)


def get_settings() -> Settings:
    """Return fresh settings snapshot so env changes in tests take effect."""
    load_dotenv(BACKEND_DIR / ".env", override=False)
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    model = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite").strip() or "gemini-3.5-flash-lite"
    db_url = os.getenv("DATABASE_URL", f"sqlite:///{(BACKEND_DIR / 'promptly.db').as_posix()}")
    cors = tuple(
        _parse_cors_origins(os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"))
    )
    max_size = int(os.getenv("MAX_REQUEST_SIZE", "2097152"))
    return Settings(
        gemini_api_key=api_key,
        gemini_model=model,
        database_url=db_url,
        cors_origins=cors,
        max_request_size=max_size,
    )


settings = get_settings()
