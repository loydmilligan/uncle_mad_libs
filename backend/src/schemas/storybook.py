"""Storybook schemas for API requests and responses."""
from datetime import datetime
from typing import Optional, List
from uuid import UUID

from pydantic import BaseModel, Field

from ..models.enums import StoryBookStatus, NarrationType, AssetType


# Timeline segment schema
class TimelineSegment(BaseModel):
    """A segment in the story book timeline."""

    asset_id: UUID
    start_time: float = Field(..., description="Start time in seconds")
    duration: float = Field(..., description="Duration in seconds")
    asset_type: AssetType
    transition: str = Field(default="cut", pattern="^(fade|cut|none)$")


class TimelineData(BaseModel):
    """Complete timeline structure."""

    segments: List[TimelineSegment]
    total_duration: float = Field(..., description="Total duration in seconds")


# TTS configuration schema
class TTSConfig(BaseModel):
    """Text-to-speech configuration."""

    service: str = Field(..., pattern="^(elevenlabs|azure|google)$")
    voice_id: str
    settings: dict = Field(default_factory=dict)


# Request schemas
class StoryBookCreateRequest(BaseModel):
    """Request to create a story book from a mad lib."""

    title: str = Field(..., min_length=3, max_length=200)
    description: Optional[str] = Field(None, max_length=1000)


class TimelineUpdateRequest(BaseModel):
    """Request to update story book timeline."""

    timeline: TimelineData


class ImageGenerationRequest(BaseModel):
    """Request to generate a transition image."""

    prompt: str = Field(..., min_length=10, max_length=1000)
    position: int = Field(..., ge=0, description="Position in timeline")
    style: Optional[str] = Field(None, description="Image style/theme")


class NarrationUploadRequest(BaseModel):
    """Request metadata for narration upload."""

    narration_type: NarrationType
    duration: Optional[float] = Field(None, description="Duration in seconds")
    tts_config: Optional[TTSConfig] = None


class NarrationGenerateRequest(BaseModel):
    """Request to generate TTS narration."""

    text: str = Field(..., min_length=10, max_length=10000)
    tts_config: TTSConfig


class PublishRequest(BaseModel):
    """Request to publish a story book."""

    confirm: bool = Field(..., description="Confirmation to publish")


# Response schemas
class StoryBookAssetResponse(BaseModel):
    """Story book asset summary in response."""

    id: UUID
    asset_type: AssetType
    asset_url: str
    thumbnail_url: Optional[str]
    position: int
    duration: Optional[float]
    title: Optional[str]
    caption: Optional[str]
    generation_prompt: Optional[str]
    created_at: datetime

    model_config = {"from_attributes": True}


class StoryBookResponse(BaseModel):
    """Story book response."""

    id: UUID
    madlib_id: UUID
    uncle_mat_id: UUID
    title: str
    description: Optional[str]
    status: StoryBookStatus
    narration_type: NarrationType
    narration_url: Optional[str]
    narration_duration: Optional[float]
    timeline: dict
    published_url: Optional[str]
    published_at: Optional[datetime]
    total_duration: Optional[float]
    view_count: int
    extra_metadata: dict
    created_at: datetime
    updated_at: datetime

    # Include assets if requested
    assets: Optional[List[StoryBookAssetResponse]] = None

    model_config = {"from_attributes": True}


class StoryBookListItem(BaseModel):
    """Story book list item (summary)."""

    id: UUID
    madlib_id: UUID
    title: str
    status: StoryBookStatus
    total_duration: Optional[float]
    view_count: int
    created_at: datetime
    published_at: Optional[datetime]

    model_config = {"from_attributes": True}


class StoryBookListResponse(BaseModel):
    """List of story books with pagination."""

    items: List[StoryBookListItem]
    total: int
    page: int = 1
    per_page: int = 50


class ImageGenerationResponse(BaseModel):
    """Response after generating an image."""

    asset_id: UUID
    asset_url: str
    thumbnail_url: Optional[str]
    position: int


class NarrationResponse(BaseModel):
    """Response after uploading/generating narration."""

    narration_url: str
    narration_duration: float
    narration_type: NarrationType
