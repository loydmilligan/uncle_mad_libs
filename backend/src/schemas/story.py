"""Story schemas for API requests and responses."""
from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, Field, field_validator

from ..models.enums import StoryStatus, StoryType


# Story elements sub-schemas
class CharacterSchema(BaseModel):
    """Character in a story."""

    name: str
    role: str = Field(..., pattern="^(main|antagonist|supporting)$")
    description: str = ""


class SettingSchema(BaseModel):
    """Story setting."""

    time: str
    place: str
    atmosphere: str = ""


class PlotSchema(BaseModel):
    """Story plot structure."""

    beginning: str
    middle: str
    end: str


class StoryElementsSchema(BaseModel):
    """Complete story elements."""

    characters: list[CharacterSchema]
    setting: SettingSchema
    plot: PlotSchema
    moral: str
    style: str = "narrative"
    themes: list[str] = []


# Request schemas
class StoryCreateRequest(BaseModel):
    """Request to create a new story."""

    group_id: Optional[UUID] = Field(None, alias="groupId")
    title: str = Field(..., min_length=3, max_length=200)
    story_type: StoryType = Field(..., alias="storyType")
    story_text: str = Field(..., min_length=100, max_length=10000, alias="storyText")
    story_elements: Optional[StoryElementsSchema] = Field(None, alias="storyElements")

    @field_validator("group_id", mode="before")
    @classmethod
    def empty_str_to_none(cls, v):
        """Convert empty string to None for optional UUID field."""
        if v == "" or v is None:
            return None
        return v

    model_config = {"populate_by_name": True}  # Accept both snake_case and camelCase


class StoryUpdateRequest(BaseModel):
    """Request to update a story."""

    group_id: Optional[UUID] = Field(None, alias="groupId")
    title: Optional[str] = Field(None, min_length=3, max_length=200)
    story_text: Optional[str] = Field(None, min_length=100, max_length=10000, alias="storyText")
    story_elements: Optional[StoryElementsSchema] = Field(None, alias="storyElements")

    @field_validator("group_id", mode="before")
    @classmethod
    def empty_str_to_none(cls, v):
        """Convert empty string to None for optional UUID field."""
        if v == "" or v is None:
            return None
        return v

    model_config = {"populate_by_name": True}  # Accept both snake_case and camelCase


class StoryGenerateRequest(BaseModel):
    """Request to generate a story with AI."""

    story_type: StoryType
    requirements: dict = Field(..., description="Story requirements (themes, characters, etc.)")
    session_id: Optional[str] = None


# Response schemas
class StoryResponse(BaseModel):
    """Story response."""

    id: UUID
    group_id: Optional[UUID] = Field(None, serialization_alias="groupId")
    created_by: UUID = Field(..., serialization_alias="createdBy")
    title: str
    story_type: StoryType = Field(..., serialization_alias="storyType")
    story_text: str = Field(..., serialization_alias="storyText")
    story_elements: dict = Field(..., serialization_alias="storyElements")
    status: StoryStatus
    finalized_at: Optional[datetime] = Field(None, serialization_alias="finalizedAt")
    created_at: datetime = Field(..., serialization_alias="createdAt")
    updated_at: datetime = Field(..., serialization_alias="updatedAt")

    model_config = {"from_attributes": True, "populate_by_name": True}


class StoryListItem(BaseModel):
    """Story list item (summary)."""

    id: UUID
    title: str
    story_type: StoryType = Field(..., serialization_alias="storyType")
    story_text: str = Field(..., serialization_alias="storyText")
    status: StoryStatus
    group_id: Optional[UUID] = Field(None, serialization_alias="groupId")
    created_by: UUID = Field(..., serialization_alias="createdBy")
    created_at: datetime = Field(..., serialization_alias="createdAt")
    updated_at: datetime = Field(..., serialization_alias="updatedAt")

    model_config = {"from_attributes": True, "populate_by_name": True}


class StoryListResponse(BaseModel):
    """List of stories with pagination."""

    items: list[StoryListItem]
    total: int
    page: int = 1
    per_page: int = 50


# Chat schemas
class ChatMessageRequest(BaseModel):
    """Chat message from user."""

    message: str
    session_id: Optional[str] = Field(None, alias="sessionId")
    story_type: StoryType = Field(..., alias="storyType")
    group_id: Optional[UUID] = Field(None, alias="groupId")

    model_config = {"populate_by_name": True}  # Accept both snake_case and camelCase


class ChatMessageResponse(BaseModel):
    """Chat message response from AI."""

    message: str
    session_id: str = Field(..., serialization_alias="sessionId")
    metadata: Optional[dict] = Field(None, description="Includes story_elements when extracted")

    model_config = {"populate_by_name": True, "by_alias": True}


class ChatMessage(BaseModel):
    """Single chat message."""

    role: str
    content: str
    timestamp: str


class ChatHistoryResponse(BaseModel):
    """Chat history response."""

    session_id: str
    messages: list[ChatMessage]
    story_type: str
    created_at: str


# Activation schemas
class StoryActivationResponse(BaseModel):
    """Response for story activation."""

    id: UUID
    title: str
    status: StoryStatus
    is_active: bool = Field(..., serialization_alias="isActive")
    activated_at: Optional[datetime] = Field(None, serialization_alias="activatedAt")
    group_id: Optional[UUID] = Field(None, serialization_alias="groupId")

    model_config = {"from_attributes": True, "populate_by_name": True}


class LibberStoryItem(BaseModel):
    """Story item for Libber view."""

    id: UUID
    title: str
    story_type: StoryType = Field(..., serialization_alias="storyType")
    status: StoryStatus
    is_active: bool = Field(..., serialization_alias="isActive")
    can_interact: bool = Field(..., serialization_alias="canInteract")
    can_view: bool = Field(..., serialization_alias="canView")
    activated_at: Optional[datetime] = Field(None, serialization_alias="activatedAt")
    created_at: datetime = Field(..., serialization_alias="createdAt")

    model_config = {"from_attributes": True, "populate_by_name": True}


class LibberStoryListResponse(BaseModel):
    """List of stories for Libber with pagination."""

    items: list[LibberStoryItem]
    total: int
    page: int = 1
    per_page: int = 50


class ActiveStoryResponse(BaseModel):
    """Response for getting active story of a group."""

    story: Optional[StoryResponse] = None
    has_active_story: bool = Field(..., serialization_alias="hasActiveStory")


class SetActiveStoryRequest(BaseModel):
    """Request to set the active story for a group."""

    story_id: Optional[UUID] = Field(None, alias="storyId", description="Story ID to set as active, or null to clear")

    model_config = {"populate_by_name": True}


# Regeneration request schemas
class RegenerateStoryRequest(BaseModel):
    """Request to regenerate story with updated metadata."""

    story_id: str = Field(..., alias="storyId")
    story_text: str = Field(..., alias="storyText")
    metadata: dict
    changed_fields: list[str] = Field(..., alias="changedFields")

    model_config = {"populate_by_name": True}


class RegenerateFieldRequest(BaseModel):
    """Request to regenerate a single metadata field."""

    story_text: str = Field(..., alias="storyText")
    field_name: str = Field(..., alias="fieldName")
    current_metadata: dict = Field(..., alias="currentMetadata")

    model_config = {"populate_by_name": True}
