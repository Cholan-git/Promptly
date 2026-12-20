"""Health and AI mode status endpoints."""

from __future__ import annotations

from fastapi import APIRouter

from app.schemas import AIStatusResponse
from app.services import get_ai_status

router = APIRouter(prefix="/api", tags=["system"])


@router.get("/health")
def health_check() -> dict[str, str]:
    status = get_ai_status()
    return {"status": "ok", "mode": status["mode"]}


@router.get("/status", response_model=AIStatusResponse)
def ai_status() -> AIStatusResponse:
    return AIStatusResponse(**get_ai_status())
