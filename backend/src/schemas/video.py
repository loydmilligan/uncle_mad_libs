"""
Video Pydantic Schemas
Request and response schemas for AI-generated videos.
"""
from datetime import datetime
from typing import Dict, List, Optional
from uuid import UUID

from pydantic import BaseModel, Field, ConfigDict

from .base import BaseSchema, TimestampSchema


class VideoBase(BaseModel):
    """Base video schema."""

    word_submission_id: UUID
    libber_id: UUID
    session_id: UUID
    prompt_text: str
    generation_metadata: Dict = Field(default_factory=dict)


class VideoResponse(VideoBase, TimestampSchema):
    """Schema for video response."""

    id: UUID
    status: str
    runway_task_id: Optional[str] = None
    processing_started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    failed_at: Optional[datetime] = None
    s3_key: Optional[str] = None
    cdn_url: Optional[str] = None
    duration_seconds: Optional[int] = None
    file_size_bytes: Optional[int] = None
    error_message: Optional[str] = None
    retry_count: int = 0

    model_config = ConfigDict(from_attributes=True)


class VideoListItem(BaseModel):
    """Schema for video list item (minimal info)."""

    id: UUID
    word_submission_id: UUID
    status: str
    cdn_url: Optional[str] = None
    duration_seconds: Optional[int] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class VideoListResponse(BaseModel):
    """Schema for video list response."""

    items: List[VideoListItem]
    total: int


class VideoStatusResponse(BaseModel):
    """Schema for video generation status check."""

    id: UUID
    status: str
    progress: int = Field(ge=0, le=100, description="Progress percentage 0-100")
    cdn_url: Optional[str] = None
    error_message: Optional[str] = None
    estimated_completion_seconds: Optional[int] = None
    processing_duration_seconds: Optional[int] = None


class VideoGenerationRequest(BaseModel):
    """Schema for initiating video generation."""

    word_submission_id: UUID


class VideoGenerationResponse(BaseModel):
    """Schema for video generation initiation response."""

    video: VideoResponse
    message: str
    estimated_completion_time: str  # Human-readable estimate


class VideoRetryRequest(BaseModel):
    """Schema for retrying failed video generation."""

    pass  # No additional data needed


class VideoRetryResponse(BaseModel):
    """Schema for video retry response."""

    video: VideoResponse
    message: str
    retry_count: int


class VideoMetadata(BaseModel):
    """Schema for video generation metadata."""

    word: str
    blank_type: str
    context: str = ""
    style: str = "simple"
    characters: List[str] = Field(default_factory=list)
    scene_description: str = ""
    reference_word: Optional[str] = None
    relationship_type: Optional[str] = None


class VideoStatsResponse(BaseModel):
    """Schema for video statistics (for analytics)."""

    total_videos: int
    pending: int
    processing: int
    completed: int
    failed: int
    total_duration_seconds: int
    total_file_size_bytes: int
    average_generation_time_seconds: Optional[float] = None


class VideoDetailsResponse(BaseModel):
    """Schema for detailed video information."""

    video: VideoResponse
    word: str
    blank_type: str
    libber_display_name: str
    session_number: int
    story_title: Optional[str] = None
