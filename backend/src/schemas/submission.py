"""
Word Submission Pydantic Schemas
Request and response schemas for Libber word submissions.
"""
from datetime import datetime
from typing import List, Optional
from uuid import UUID

from pydantic import BaseModel, Field, ConfigDict

from .base import BaseSchema, TimestampSchema


class SubmissionBase(BaseModel):
    """Base submission schema."""

    blank_id: UUID
    session_id: UUID
    libber_id: UUID
    word: str = Field(min_length=1, max_length=50)


class SubmissionTextCreate(BaseModel):
    """Schema for creating a text word submission."""

    blank_id: UUID
    word: str = Field(min_length=1, max_length=50)


class SubmissionVoiceCreate(BaseModel):
    """Schema for creating a voice word submission."""

    blank_id: UUID
    # Audio data is sent as multipart/form-data, not in JSON


class SubmissionResponse(SubmissionBase, TimestampSchema):
    """Schema for submission response."""

    id: UUID
    input_method: str
    transcription_confidence: Optional[float] = None
    moderation_status: str
    moderation_flags: List[str] = Field(default_factory=list)
    video_id: Optional[UUID] = None
    is_final_selection: bool = False
    submitted_at: datetime
    reviewed_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


class SubmissionListItem(BaseModel):
    """Schema for submission list item (minimal info)."""

    id: UUID
    blank_id: UUID
    word: str
    input_method: str
    moderation_status: str
    is_final_selection: bool
    submitted_at: datetime

    model_config = ConfigDict(from_attributes=True)


class SubmissionListResponse(BaseModel):
    """Schema for submission list response."""

    items: List[SubmissionListItem]
    total: int


class SubmissionValidationResult(BaseModel):
    """Schema for submission validation result."""

    is_valid: bool
    feedback_message: str
    suggestions: List[str] = Field(default_factory=list)


class SubmissionApproveRequest(BaseModel):
    """Schema for approving a submission (Uncle Mat manual review)."""

    pass  # No data needed to approve


class SubmissionRejectRequest(BaseModel):
    """Schema for rejecting a submission (Uncle Mat manual review)."""

    flags: List[str] = Field(min_length=1)


class SubmissionSelectFinalRequest(BaseModel):
    """Schema for selecting a submission as final (Uncle Mat)."""

    pass  # No data needed to select


class SubmissionTextResponse(BaseModel):
    """Schema for text submission creation response."""

    submission: SubmissionResponse
    message: str


class SubmissionVoiceResponse(BaseModel):
    """Schema for voice submission creation response."""

    submission: SubmissionResponse
    transcription: str
    confidence: float
    message: str


class SubmissionModerationResponse(BaseModel):
    """Schema for submission moderation response."""

    submission: SubmissionResponse
    is_appropriate: bool
    flags: List[str] = Field(default_factory=list)
    message: str
