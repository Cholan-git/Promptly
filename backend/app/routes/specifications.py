"""Project specification generation, editing, and approval endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Specification
from app.models.project import utcnow
from app.routes.projects import get_project_or_404, project_to_dict
from app.schemas import SpecificationResponse, SpecificationUpdate
from app.services import AIServiceError, generate_specification

router = APIRouter(prefix="/api/projects/{project_id}/specification", tags=["specifications"])


def _to_response(spec: Specification, mode: str | None = None, notice: str | None = None) -> SpecificationResponse:
    resolved_mode = mode or ("demo" if spec.is_demo else "live")
    return SpecificationResponse(
        id=spec.id,
        project_id=spec.project_id,
        content=spec.content,
        approved=spec.approved,
        is_demo=spec.is_demo,
        updated_at=spec.updated_at,
        mode=resolved_mode,
        notice=notice,
    )


@router.get("", response_model=SpecificationResponse)
def get_specification(project_id: int, db: Session = Depends(get_db)) -> SpecificationResponse:
    project = get_project_or_404(project_id, db, load_relations=True)
    if not project.specification:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No specification has been generated for this project yet.",
        )
    return _to_response(project.specification)


@router.post("/generate", response_model=SpecificationResponse)
def generate_project_specification(project_id: int, db: Session = Depends(get_db)) -> SpecificationResponse:
    project = get_project_or_404(project_id, db, load_relations=True)
    messages = [
        {"role": m.role, "content": m.content, "topic": m.topic}
        for m in project.messages
    ]

    try:
        ai_result = generate_specification(project_to_dict(project), messages)
    except AIServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc

    spec = project.specification
    if spec is None:
        spec = Specification(
            project_id=project.id,
            content=ai_result.content,
            approved=False,
            is_demo=ai_result.is_demo,
            updated_at=utcnow(),
        )
        db.add(spec)
    else:
        spec.content = ai_result.content
        spec.approved = False
        spec.is_demo = ai_result.is_demo
        spec.updated_at = utcnow()

    if project.status in ("discovery", "approved", "completed"):
        project.status = "specification"
    project.updated_at = utcnow()
    db.commit()
    db.refresh(spec)
    return _to_response(spec, mode=ai_result.mode, notice=ai_result.notice)


@router.put("", response_model=SpecificationResponse)
def update_specification(
    project_id: int,
    payload: SpecificationUpdate,
    db: Session = Depends(get_db),
) -> SpecificationResponse:
    project = get_project_or_404(project_id, db, load_relations=True)
    spec = project.specification
    if spec is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No specification exists yet. Generate one first.",
        )
    spec.content = payload.content
    spec.updated_at = utcnow()
    project.updated_at = utcnow()
    db.commit()
    db.refresh(spec)
    return _to_response(spec)


@router.post("/approve", response_model=SpecificationResponse)
def approve_specification(project_id: int, db: Session = Depends(get_db)) -> SpecificationResponse:
    project = get_project_or_404(project_id, db, load_relations=True)
    spec = project.specification
    if spec is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Generate a project specification before approving it.",
        )
    spec.approved = True
    spec.updated_at = utcnow()
    if project.status in ("discovery", "specification"):
        project.status = "approved"
    project.updated_at = utcnow()
    db.commit()
    db.refresh(spec)
    return _to_response(spec)
