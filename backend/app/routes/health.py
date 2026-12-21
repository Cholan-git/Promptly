"""Health and AI mode status endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Response, status

from app.config import get_settings
from app.database import check_db_connection
from app.schemas import AIStatusResponse
from app.services import get_ai_status

router = APIRouter(prefix="/api", tags=["system"])


@router.get("/health")
def health_check(response: Response) -> dict[str, str]:
    db_ok = check_db_connection()
    ai_info = get_ai_status()
    cfg = get_settings()
    if not db_ok:
        response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE
        return {
            "status": "degraded",
            "database": "unreachable",
            "mode": ai_info["mode"],
            "environment": cfg.environment,
        }
    return {
        "status": "ok",
        "database": "connected",
        "mode": ai_info["mode"],
        "environment": cfg.environment,
    }


@router.get("/status", response_model=AIStatusResponse)
def ai_status() -> AIStatusResponse:
    return AIStatusResponse(**get_ai_status())
