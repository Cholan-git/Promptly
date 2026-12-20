"""BA Documentation and AI Development Prompt generation & editing endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.constants import DOCUMENT_TYPES
from app.database import get_db
from app.models import Document
from app.models.project import utcnow
from app.routes.projects import get_project_or_404, project_to_dict
from app.schemas import DocumentGenerateRequest, DocumentResponse, DocumentUpdate
from app.services import AIServiceError, generate_ba_document, generate_dev_prompt

router = APIRouter(prefix="/api/projects/{project_id}/documents", tags=["documents"])


def _validate_doc_type(document_type: str) -> None:
    if document_type not in DOCUMENT_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid document_type '{document_type}'. Expected one of: {', '.join(DOCUMENT_TYPES)}.",
        )


def _to_response(doc: Document, mode: str | None = None, notice: str | None = None) -> DocumentResponse:
    return DocumentResponse(
        id=doc.id,
        project_id=doc.project_id,
        document_type=doc.document_type,
        content=doc.content,
        is_demo=doc.is_demo,
        created_at=doc.created_at,
        updated_at=doc.updated_at,
        mode=mode or ("demo" if doc.is_demo else "live"),
        notice=notice,
    )


@router.get("", response_model=list[DocumentResponse])
def list_documents(project_id: int, db: Session = Depends(get_db)) -> list[DocumentResponse]:
    project = get_project_or_404(project_id, db, load_relations=True)
    return [_to_response(d) for d in project.documents]


@router.get("/{document_type}", response_model=DocumentResponse)
def get_document(project_id: int, document_type: str, db: Session = Depends(get_db)) -> DocumentResponse:
    _validate_doc_type(document_type)
    project = get_project_or_404(project_id, db, load_relations=True)
    doc = next((d for d in project.documents if d.document_type == document_type), None)
    if not doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Document '{document_type}' has not been generated yet.",
        )
    return _to_response(doc)


@router.post("/{document_type}/generate", response_model=DocumentResponse)
def generate_document(
    project_id: int,
    document_type: str,
    payload: DocumentGenerateRequest | None = None,
    db: Session = Depends(get_db),
) -> DocumentResponse:
    _validate_doc_type(document_type)
    project = get_project_or_404(project_id, db, load_relations=True)

    spec = project.specification
    if spec is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Generate and approve a project specification before generating documents.",
        )
    if not spec.approved:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please approve the project specification before generating documents.",
        )

    preferred_stack = payload.preferred_stack if payload and payload.preferred_stack else None
    if preferred_stack and preferred_stack != project.preferred_stack:
        project.preferred_stack = preferred_stack

    proj_dict = project_to_dict(project)
    try:
        if document_type == "ba_doc":
            ai_result = generate_ba_document(proj_dict, spec.content)
        else:
            ai_result = generate_dev_prompt(proj_dict, spec.content, preferred_stack=preferred_stack)
    except AIServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc

    existing = next((d for d in project.documents if d.document_type == document_type), None)
    now = utcnow()
    if existing is None:
        doc = Document(
            project_id=project.id,
            document_type=document_type,
            content=ai_result.content,
            is_demo=ai_result.is_demo,
            created_at=now,
            updated_at=now,
        )
        db.add(doc)
    else:
        doc = existing
        doc.content = ai_result.content
        doc.is_demo = ai_result.is_demo
        doc.updated_at = now

    db.flush()
    all_types = {d.document_type for d in project.documents}
    all_types.add(document_type)
    if all_types.issuperset(DOCUMENT_TYPES):
        project.status = "completed"
    project.updated_at = now
    db.commit()
    db.refresh(doc)
    return _to_response(doc, mode=ai_result.mode, notice=ai_result.notice)


@router.put("/{document_type}", response_model=DocumentResponse)
def update_document(
    project_id: int,
    document_type: str,
    payload: DocumentUpdate,
    db: Session = Depends(get_db),
) -> DocumentResponse:
    _validate_doc_type(document_type)
    project = get_project_or_404(project_id, db, load_relations=True)
    doc = next((d for d in project.documents if d.document_type == document_type), None)
    if not doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Document '{document_type}' has not been generated yet.",
        )
    doc.content = payload.content
    doc.updated_at = utcnow()
    project.updated_at = utcnow()
    db.commit()
    db.refresh(doc)
    return _to_response(doc)
