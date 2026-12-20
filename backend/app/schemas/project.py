"""Pydantic schemas for API request validation and serialization."""

from __future__ import annotations

from datetime import datetime
from typing import Literal
from pydantic import BaseModel, ConfigDict, Field, field_validator


def _strip_text(value: str) -> str:
    return value.strip()


class AIStatusResponse(BaseModel):
    mode: Literal["live", "demo"]
    ai_configured: bool
    model: str
    message: str


class ProjectCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=200)
    description: str = Field(..., min_length=10, max_length=5000)
    problem_statement: str = Field(default="", max_length=5000)
    target_audience: str = Field(default="", max_length=2000)
    preferred_stack: str = Field(default="", max_length=300)

    _strip = field_validator(
        "name", "description", "problem_statement", "target_audience", "preferred_stack", mode="before"
    )(lambda v: v.strip() if isinstance(v, str) else v)


class ProjectUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=200)
    description: str | None = Field(default=None, min_length=10, max_length=5000)
    problem_statement: str | None = Field(default=None, max_length=5000)
    target_audience: str | None = Field(default=None, max_length=2000)
    preferred_stack: str | None = Field(default=None, max_length=300)
    status: Literal["discovery", "specification", "approved", "completed"] | None = None

    _strip = field_validator(
        "name", "description", "problem_statement", "target_audience", "preferred_stack", mode="before"
    )(lambda v: v.strip() if isinstance(v, str) else v)


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    description: str
    problem_statement: str
    target_audience: str
    preferred_stack: str
    status: str
    created_at: datetime
    updated_at: datetime
    message_count: int = 0
    has_specification: bool = False
    spec_approved: bool = False
    document_count: int = 0


class MessageCreate(BaseModel):
    content: str = Field(..., min_length=1, max_length=5000)

    _strip = field_validator("content", mode="before")(lambda v: v.strip() if isinstance(v, str) else v)


class MessageUpdate(BaseModel):
    content: str = Field(..., min_length=1, max_length=5000)

    _strip = field_validator("content", mode="before")(lambda v: v.strip() if isinstance(v, str) else v)


class MessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    project_id: int
    role: str
    content: str
    topic: str | None = None
    is_demo: bool = False
    created_at: datetime


class DiscoveryAreaStatus(BaseModel):
    id: str
    label: str
    covered: bool


class DiscoveryProgress(BaseModel):
    covered_count: int
    total_count: int
    percent: int
    is_complete: bool
    areas: list[DiscoveryAreaStatus]


class DiscoveryStateResponse(BaseModel):
    project_id: int
    mode: Literal["live", "demo"]
    messages: list[MessageResponse]
    progress: DiscoveryProgress


class SendMessageResponse(BaseModel):
    user_message: MessageResponse
    assistant_message: MessageResponse
    progress: DiscoveryProgress
    mode: Literal["live", "demo"]
    notice: str | None = None


class DiscoveryFinishResponse(BaseModel):
    project_status: str
    progress: DiscoveryProgress
    message: str


class SpecificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    project_id: int
    content: str
    approved: bool
    is_demo: bool
    updated_at: datetime
    mode: Literal["live", "demo"] = "demo"
    notice: str | None = None


class SpecificationUpdate(BaseModel):
    content: str = Field(..., min_length=10, max_length=200000)

    _strip = field_validator("content", mode="before")(lambda v: v.strip() if isinstance(v, str) else v)


class DocumentGenerateRequest(BaseModel):
    preferred_stack: str | None = Field(default=None, max_length=300)

    _strip = field_validator("preferred_stack", mode="before")(
        lambda v: v.strip() if isinstance(v, str) else v
    )


class DocumentUpdate(BaseModel):
    content: str = Field(..., min_length=10, max_length=300000)

    _strip = field_validator("content", mode="before")(lambda v: v.strip() if isinstance(v, str) else v)


class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    project_id: int
    document_type: str
    content: str
    is_demo: bool
    created_at: datetime
    updated_at: datetime
    mode: Literal["live", "demo"] = "demo"
    notice: str | None = None


class ProjectDetailResponse(ProjectResponse):
    messages: list[MessageResponse] = []
    specification: SpecificationResponse | None = None
    documents: list[DocumentResponse] = []
