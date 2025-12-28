"""Asset schemas for API requests and responses."""
from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, Field

from ..models.enums import AssetType


# Request schemas
class AssetCreateRequest(BaseModel):
    """Request to create a story book asset."""

    asset_type: AssetType
    asset_url: str = Field(..., max_length=500)
    thumbnail_url: Optional[str] = Field(None, max_length=500)
    position: int = Field(..., ge=0, description="Position in timeline")
    duration: Optional[float] = Field(None, ge=0, description="Duration in seconds")
    title: Optional[str] = Field(None, max_length=200)
    caption: Optional[str] = Field(None, max_length=1000)

    # Optional references
    video_id: Optional[UUID] = None
    submission_id: Optional[UUID] = None

    # For AI-generated images
    generation_prompt: Optional[str] = None
    generation_params: dict = Field(default_factory=dict)


class AssetUpdateRequest(BaseModel):
    """Request to update asset details."""

    position: Optional[int] = Field(None, ge=0)
    title: Optional[str] = Field(None, max_length=200)
    caption: Optional[str] = Field(None, max_length=1000)
    thumbnail_url: Optional[str] = Field(None, max_length=500)


# Response schemas
class AssetResponse(BaseModel):
    """Complete asset response."""

    id: UUID
    storybook_id: UUID
    video_id: Optional[UUID]
    submission_id: Optional[UUID]
    asset_type: AssetType
    asset_url: str
    thumbnail_url: Optional[str]
    position: int
    duration: Optional[float]
    title: Optional[str]
    caption: Optional[str]
    generation_prompt: Optional[str]
    generation_params: dict
    extra_metadata: dict
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class AssetListResponse(BaseModel):
    """List of assets for a story book."""

    assets: list[AssetResponse]
    total: int
