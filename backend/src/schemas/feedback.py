"""Pydantic schemas for feedback messages."""
from datetime import datetime
from typing import Optional, List
from uuid import UUID

from pydantic import BaseModel, Field, field_validator

from ..models.enums import EncouragementType


# Base schemas
class FeedbackMessageBase(BaseModel):
    """Base schema for feedback message."""

    encouragement_type: EncouragementType
    message: str = Field(min_length=1, max_length=1000)


class FeedbackMessageCreate(FeedbackMessageBase):
    """Schema for creating feedback message."""

    submission_id: UUID

    @field_validator('message')
    @classmethod
    def validate_message(cls, v: str) -> str:
        """Validate message is not empty after stripping."""
        if not v.strip():
            raise ValueError("Message cannot be empty")
        return v.strip()


class FeedbackMessageUpdate(BaseModel):
    """Schema for updating feedback message."""

    message: Optional[str] = Field(None, min_length=1, max_length=1000)


# Response schemas
class UncleMat(BaseModel):
    """Uncle Mat info for feedback response."""

    id: UUID
    display_name: str
    avatar_url: Optional[str] = None

    model_config = {"from_attributes": True}


class SubmissionInfo(BaseModel):
    """Submission info for feedback response."""

    id: UUID
    word: str
    blank_type: str
    submitted_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class FeedbackMessageResponse(FeedbackMessageBase):
    """Response schema for feedback message."""

    id: UUID
    uncle_mat_id: UUID
    libber_id: UUID
    submission_id: UUID
    is_read: bool
    read_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

    # Related objects
    uncle_mat: Optional[UncleMat] = None
    submission: Optional[SubmissionInfo] = None

    model_config = {"from_attributes": True}


class FeedbackListResponse(BaseModel):
    """Response schema for list of feedback messages."""

    feedback: List[FeedbackMessageResponse]
    total: int
    unread_count: int


class FeedbackMarkReadRequest(BaseModel):
    """Request schema for marking feedback as read."""

    feedback_ids: List[UUID] = Field(min_length=1)


class FeedbackMarkReadResponse(BaseModel):
    """Response schema for marking feedback as read."""

    marked_count: int
    message: str


# Selection schemas
class SelectFinalWordRequest(BaseModel):
    """Request schema for selecting final word."""

    submission_id: UUID


class SelectFinalWordResponse(BaseModel):
    """Response schema for selecting final word."""

    submission_id: UUID
    word: str
    blank_id: UUID
    message: str


class ClearSelectionResponse(BaseModel):
    """Response schema for clearing final selection."""

    blank_id: UUID
    message: str


# Combination schemas
class CombineSubmissionsRequest(BaseModel):
    """Request schema for combining submissions."""

    submission_ids: List[UUID] = Field(min_length=2, max_length=4)

    @field_validator('submission_ids')
    @classmethod
    def validate_unique_submissions(cls, v: List[UUID]) -> List[UUID]:
        """Ensure submission IDs are unique."""
        if len(v) != len(set(v)):
            raise ValueError("Submission IDs must be unique")
        return v


class CombineSubmissionsResponse(BaseModel):
    """Response schema for combining submissions."""

    submission_id: UUID
    combined_word: str
    original_words: List[str]
    blank_id: UUID
    message: str


# Review schemas
class VideoInfo(BaseModel):
    """Video information for submissions."""

    id: UUID
    status: str
    cdn_url: Optional[str] = None
    duration_seconds: Optional[int] = None
    progress: Optional[int] = None


class SubmissionReview(BaseModel):
    """Submission information for review."""

    id: UUID
    word: str
    libber_id: UUID
    libber_name: str
    input_method: str
    submitted_at: Optional[str] = None
    is_final_selection: bool
    moderation_status: str
    videos: List[VideoInfo] = []


class BlankReview(BaseModel):
    """Blank information with submissions for review."""

    blank_id: UUID
    position: int
    blank_type: str
    context: str
    reference_word: Optional[str] = None
    submissions: List[SubmissionReview]
    submission_count: int
    has_final_selection: bool


class MadLibSubmissionsResponse(BaseModel):
    """Response schema for mad lib submissions review."""

    madlib_id: UUID
    blanks: List[BlankReview]
    total_blanks: int
    total_submissions: int


class LibberDetail(BaseModel):
    """Libber details for submission."""

    id: UUID
    display_name: str
    age: Optional[int] = None


class SessionDetail(BaseModel):
    """Session details for submission."""

    id: UUID
    completed_at: Optional[str] = None
    performance_score: Optional[float] = None


class SubmissionDetail(BaseModel):
    """Detailed submission information."""

    id: UUID
    word: str
    libber: LibberDetail
    session: SessionDetail
    input_method: str
    transcription_confidence: Optional[float] = None
    submitted_at: Optional[str] = None
    is_final_selection: bool
    video: Optional[VideoInfo] = None


class BlankDetail(BaseModel):
    """Detailed blank information."""

    id: UUID
    position: int
    blank_type: str
    context: str
    reference_word: Optional[str] = None
    educational_note: Optional[str] = None


class MadLibInfo(BaseModel):
    """Mad lib information."""

    id: UUID
    title: str


class BlankSubmissionsResponse(BaseModel):
    """Response schema for blank submissions with details."""

    blank: BlankDetail
    madlib: MadLibInfo
    submissions: List[SubmissionDetail]
    total_submissions: int
    has_final_selection: bool


class SubmissionStatistics(BaseModel):
    """Statistics for mad lib submissions."""

    total_blanks: int
    blanks_with_submissions: int
    blanks_with_selections: int
    total_submissions: int
    unique_libbers: int
    completion_percentage: float


# Custom word schemas
class CustomWordRequest(BaseModel):
    """Request schema for creating a custom word."""

    word: str = Field(min_length=1, max_length=100)

    @field_validator('word')
    @classmethod
    def validate_word(cls, v: str) -> str:
        """Validate word is not empty after stripping."""
        if not v.strip():
            raise ValueError("Word cannot be empty")
        return v.strip()


class CustomWordResponse(BaseModel):
    """Response schema for custom word creation."""

    submission_id: UUID
    word: str
    blank_id: UUID
    video_id: Optional[UUID] = None
    message: str
