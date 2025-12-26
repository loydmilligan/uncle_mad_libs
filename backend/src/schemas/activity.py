"""
Learning Activity Pydantic Schemas
Request and response schemas for educational learning activities.
"""
from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, Field, ConfigDict

from .base import BaseSchema, TimestampSchema


class ActivityBase(BaseModel):
    """Base activity schema."""

    session_id: UUID
    blank_id: UUID
    activity_type: str
    blank_type: str
    activity_data: dict = Field(default_factory=dict)


class ActivityCreate(ActivityBase):
    """Schema for creating a new activity."""

    pass


class ActivityResponse(ActivityBase, TimestampSchema):
    """Schema for activity response."""

    id: UUID
    started_at: datetime
    completed_at: Optional[datetime] = None
    completion_status: str
    performance_data: dict = Field(default_factory=dict)

    model_config = ConfigDict(from_attributes=True)


class ActivityListItem(BaseModel):
    """Schema for activity list item (minimal info)."""

    id: UUID
    activity_type: str
    blank_type: str
    completion_status: str
    started_at: datetime
    completed_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


class ActivityListResponse(BaseModel):
    """Schema for activity list response."""

    items: list[ActivityListItem]
    total: int


class ActivityPerformanceData(BaseModel):
    """Schema for activity performance data."""

    attempts: int = 0
    correct_answers: int = 0
    total_questions: int = 0
    time_seconds: int = 0
    skipped: bool = False


class ActivityCompleteRequest(BaseModel):
    """Schema for completing an activity."""

    attempts: int = Field(default=0, ge=0)
    correct_answers: int = Field(default=0, ge=0)
    total_questions: int = Field(default=0, ge=0)
    time_seconds: int = Field(default=0, ge=0)
    skipped: bool = Field(default=False)


class ActivityStartRequest(BaseModel):
    """Schema for starting an activity."""

    pass  # No data needed to start an activity


class ActivityStartResponse(BaseModel):
    """Schema for activity start response."""

    activity: ActivityResponse
    message: str

    model_config = ConfigDict(from_attributes=True)


class ActivityCompleteResponse(BaseModel):
    """Schema for activity completion response."""

    activity: ActivityResponse
    performance_score: Optional[int] = None
    feedback_message: str

    model_config = ConfigDict(from_attributes=True)
