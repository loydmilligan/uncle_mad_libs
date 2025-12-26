"""
Session Pydantic Schemas
Request and response schemas for learning sessions.
"""
from datetime import datetime
from typing import List, Optional
from uuid import UUID

from pydantic import BaseModel, Field, ConfigDict

from .base import BaseSchema, TimestampSchema


class SessionBase(BaseModel):
    """Base session schema."""

    mad_lib_id: UUID
    libber_id: UUID
    session_number: int
    blank_ids: List[UUID] = Field(min_length=3, max_length=3)


class SessionCreate(SessionBase):
    """Schema for creating a new session."""

    pass


class SessionResponse(SessionBase, TimestampSchema):
    """Schema for session response."""

    id: UUID
    status: str
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    feedback_shown: bool = False
    performance_score: Optional[int] = None

    model_config = ConfigDict(from_attributes=True)


class SessionSummary(BaseModel):
    """Schema for session progress summary."""

    session_id: UUID
    status: str
    session_number: int
    activities: dict  # {total, completed, progress_pct}
    submissions: dict  # {needed, submitted, approved, progress_pct}
    ready_for_completion: bool
    completion_reason: str
    performance_score: Optional[int] = None
    feedback_shown: bool

    model_config = ConfigDict(from_attributes=True)


class SessionListItem(BaseModel):
    """Schema for session list item (minimal info)."""

    id: UUID
    mad_lib_id: UUID
    session_number: int
    status: str
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    performance_score: Optional[int] = None

    model_config = ConfigDict(from_attributes=True)


class SessionListResponse(BaseModel):
    """Schema for session list response."""

    items: List[SessionListItem]
    total: int


class SessionCompleteRequest(BaseModel):
    """Schema for completing a session."""

    force: bool = Field(
        default=False,
        description="Force completion even if requirements not met",
    )


class SessionCompleteResponse(BaseModel):
    """Schema for session completion response."""

    session: SessionResponse
    performance_score: int
    feedback_message: str

    model_config = ConfigDict(from_attributes=True)
