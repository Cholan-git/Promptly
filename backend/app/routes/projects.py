"""Project CRUD endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import desc
from sqlalchemy.orm import Session, selectinload

from app.database import get_db
from app.models import Project
from app.models.project import utcnow
from app.schemas import (
    DocumentResponse,
    MessageResponse,
    ProjectCreate,
    ProjectDetailResponse,
    ProjectResponse,
    ProjectUpdate,
    SpecificationResponse,
)

router = APIRouter(prefix="/api/projects", tags=["projects"])


def _serialize_project(project: Project) -> ProjectResponse:
    return ProjectResponse(
        id=project.id,
        name=project.name,
        description=project.description,
        problem_statement=project.problem_statement,
        target_audience=project.target_audience,
        preferred_stack=project.preferred_stack,
        status=project.status,
        created_at=project.created_at,
        updated_at=project.updated_at,
        message_count=len(project.messages),
        has_specification=project.specification is not None,
        spec_approved=bool(project.specification and project.specification.approved),
        document_count=len(project.documents),
    )


def project_to_dict(project: Project) -> dict:
    return {
        "id": project.id,
        "name": project.name,
        "description": project.description,
        "problem_statement": project.problem_statement,
        "target_audience": project.target_audience,
        "preferred_stack": project.preferred_stack,
        "status": project.status,
    }


def get_project_or_404(project_id: int, db: Session, load_relations: bool = False) -> Project:
    query = db.query(Project)
    if load_relations:
        query = query.options(
            selectinload(Project.messages),
            selectinload(Project.specification),
            selectinload(Project.documents),
        )
    project = query.filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Project {project_id} was not found.",
        )
    return project


@router.get("", response_model=list[ProjectResponse])
def list_projects(db: Session = Depends(get_db)) -> list[ProjectResponse]:
    projects = (
        db.query(Project)
        .options(
            selectinload(Project.messages),
            selectinload(Project.specification),
            selectinload(Project.documents),
        )
        .order_by(desc(Project.updated_at), desc(Project.id))
        .all()
    )
    return [_serialize_project(p) for p in projects]


@router.post("", response_model=ProjectResponse, status_code=status.HTTP_201_CREATED)
def create_project(payload: ProjectCreate, db: Session = Depends(get_db)) -> ProjectResponse:
    project = Project(
        name=payload.name,
        description=payload.description,
        problem_statement=payload.problem_statement,
        target_audience=payload.target_audience,
        preferred_stack=payload.preferred_stack,
        status="discovery",
        created_at=utcnow(),
        updated_at=utcnow(),
    )
    db.add(project)
    db.commit()
    db.refresh(project)
    return _serialize_project(project)


@router.get("/{project_id}", response_model=ProjectDetailResponse)
def get_project(project_id: int, db: Session = Depends(get_db)) -> ProjectDetailResponse:
    project = get_project_or_404(project_id, db, load_relations=True)
    base = _serialize_project(project)
    spec_res = None
    if project.specification:
        s = project.specification
        spec_res = SpecificationResponse(
            id=s.id,
            project_id=s.project_id,
            content=s.content,
            approved=s.approved,
            is_demo=s.is_demo,
            updated_at=s.updated_at,
            mode="demo" if s.is_demo else "live",
        )
    docs_res = [
        DocumentResponse(
            id=d.id,
            project_id=d.project_id,
            document_type=d.document_type,
            content=d.content,
            is_demo=d.is_demo,
            created_at=d.created_at,
            updated_at=d.updated_at,
            mode="demo" if d.is_demo else "live",
        )
        for d in project.documents
    ]
    return ProjectDetailResponse(
        **base.model_dump(),
        messages=[MessageResponse.model_validate(m) for m in project.messages],
        specification=spec_res,
        documents=docs_res,
    )


@router.put("/{project_id}", response_model=ProjectResponse)
def update_project(
    project_id: int,
    payload: ProjectUpdate,
    db: Session = Depends(get_db),
) -> ProjectResponse:
    project = get_project_or_404(project_id, db, load_relations=True)
    update_data = payload.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if value is not None:
            setattr(project, field, value)
    project.updated_at = utcnow()
    db.commit()
    db.refresh(project)
    return _serialize_project(project)


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_project(project_id: int, db: Session = Depends(get_db)) -> Response:
    project = get_project_or_404(project_id, db)
    db.delete(project)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
