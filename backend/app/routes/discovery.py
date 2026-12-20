"""AI discovery conversation endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.constants import DISCOVERY_AREAS
from app.database import get_db
from app.models import Message, Project
from app.models.project import utcnow
from app.routes.projects import get_project_or_404, project_to_dict
from app.schemas import (
    DiscoveryFinishResponse,
    DiscoveryProgress,
    DiscoveryStateResponse,
    MessageCreate,
    MessageResponse,
    MessageUpdate,
    SendMessageResponse,
)
from app.schemas.project import DiscoveryAreaStatus
from app.services import AIServiceError, generate_discovery_reply, get_ai_status
from app.services.demo_service import infer_covered_areas

router = APIRouter(prefix="/api/projects/{project_id}", tags=["discovery"])


def _messages_to_dicts(messages: list[Message]) -> list[dict]:
    return [
        {
            "id": m.id,
            "role": m.role,
            "content": m.content,
            "topic": m.topic,
        }
        for m in messages
    ]


def _build_progress(project: Project, covered_ids: list[str] | None = None) -> DiscoveryProgress:
    if covered_ids is None:
        covered_ids = infer_covered_areas(project_to_dict(project), _messages_to_dicts(project.messages))
    covered_set = set(covered_ids)
    areas = [
        DiscoveryAreaStatus(id=a["id"], label=a["label"], covered=(a["id"] in covered_set))
        for a in DISCOVERY_AREAS
    ]
    covered_count = sum(1 for a in areas if a.covered)
    total_count = len(areas)
    percent = int(round((covered_count / total_count) * 100)) if total_count else 0
    return DiscoveryProgress(
        covered_count=covered_count,
        total_count=total_count,
        percent=percent,
        is_complete=covered_count >= total_count,
        areas=areas,
    )


@router.get("/messages", response_model=DiscoveryStateResponse)
def get_messages(project_id: int, db: Session = Depends(get_db)) -> DiscoveryStateResponse:
    project = get_project_or_404(project_id, db, load_relations=True)
    ai_info = get_ai_status()
    return DiscoveryStateResponse(
        project_id=project.id,
        mode=ai_info["mode"],
        messages=[MessageResponse.model_validate(m) for m in project.messages],
        progress=_build_progress(project),
    )


@router.post("/discovery/start", response_model=DiscoveryStateResponse)
def start_discovery(project_id: int, db: Session = Depends(get_db)) -> DiscoveryStateResponse:
    """Ensure the discovery interview has an opening AI analyst question."""
    project = get_project_or_404(project_id, db, load_relations=True)
    ai_info = get_ai_status()
    if project.messages:
        return DiscoveryStateResponse(
            project_id=project.id,
            mode=ai_info["mode"],
            messages=[MessageResponse.model_validate(m) for m in project.messages],
            progress=_build_progress(project),
        )

    try:
        ai_result = generate_discovery_reply(project_to_dict(project), [], is_opening=True)
    except AIServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc

    assistant_msg = Message(
        project_id=project.id,
        role="assistant",
        content=ai_result.content["reply"],
        topic=ai_result.content.get("next_topic"),
        is_demo=ai_result.is_demo,
        created_at=utcnow(),
    )
    db.add(assistant_msg)
    project.updated_at = utcnow()
    db.commit()
    db.refresh(project)

    return DiscoveryStateResponse(
        project_id=project.id,
        mode=ai_result.mode,
        messages=[MessageResponse.model_validate(m) for m in project.messages],
        progress=_build_progress(project, ai_result.content.get("covered_topics")),
    )


@router.post("/messages", response_model=SendMessageResponse, status_code=status.HTTP_201_CREATED)
def send_message(
    project_id: int,
    payload: MessageCreate,
    db: Session = Depends(get_db),
) -> SendMessageResponse:
    project = get_project_or_404(project_id, db, load_relations=True)

    user_msg = Message(
        project_id=project.id,
        role="user",
        content=payload.content,
        topic=None,
        is_demo=False,
        created_at=utcnow(),
    )
    db.add(user_msg)
    db.flush()

    history = _messages_to_dicts([*project.messages, user_msg])
    try:
        ai_result = generate_discovery_reply(project_to_dict(project), history, is_opening=False)
    except AIServiceError as exc:
        db.rollback()
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc

    assistant_msg = Message(
        project_id=project.id,
        role="assistant",
        content=ai_result.content["reply"],
        topic=ai_result.content.get("next_topic"),
        is_demo=ai_result.is_demo,
        created_at=utcnow(),
    )
    db.add(assistant_msg)
    project.updated_at = utcnow()
    db.commit()
    db.refresh(user_msg)
    db.refresh(assistant_msg)
    db.refresh(project)

    return SendMessageResponse(
        user_message=MessageResponse.model_validate(user_msg),
        assistant_message=MessageResponse.model_validate(assistant_msg),
        progress=_build_progress(project, ai_result.content.get("covered_topics")),
        mode=ai_result.mode,
        notice=ai_result.notice,
    )


@router.put("/messages/{message_id}", response_model=MessageResponse)
def edit_message(
    project_id: int,
    message_id: int,
    payload: MessageUpdate,
    db: Session = Depends(get_db),
) -> MessageResponse:
    """Allow users to revisit and edit their previous discovery answers."""
    project = get_project_or_404(project_id, db)
    msg = (
        db.query(Message)
        .filter(Message.id == message_id, Message.project_id == project.id)
        .first()
    )
    if not msg:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Message {message_id} was not found in project {project_id}.",
        )
    if msg.role != "user":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only your own discovery responses can be edited.",
        )

    msg.content = payload.content
    project.updated_at = utcnow()
    db.commit()
    db.refresh(msg)
    return MessageResponse.model_validate(msg)


@router.post("/discovery/finish", response_model=DiscoveryFinishResponse)
def finish_discovery(project_id: int, db: Session = Depends(get_db)) -> DiscoveryFinishResponse:
    project = get_project_or_404(project_id, db, load_relations=True)
    if project.status == "discovery":
        project.status = "specification"
    project.updated_at = utcnow()
    db.commit()
    db.refresh(project)
    return DiscoveryFinishResponse(
        project_status=project.status,
        progress=_build_progress(project),
        message="Discovery marked complete. You can now generate and review your project specification.",
    )
