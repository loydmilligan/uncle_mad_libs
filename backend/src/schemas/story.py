"""Story schemas for API requests and responses."""
from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, Field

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

    group_id: UUID
    title: str = Field(..., min_length=3, max_length=200)
    story_type: StoryType
    story_text: str = Field(..., min_length=100, max_length=10000)
    story_elements: Optional[StoryElementsSchema] = None


class StoryUpdateRequest(BaseModel):
    """Request to update a story."""

    title: Optional[str] = Field(None, min_length=3, max_length=200)
    story_text: Optional[str] = Field(None, min_length=100, max_length=10000)
    story_elements: Optional[StoryElementsSchema] = None


class StoryGenerateRequest(BaseModel):
    """Request to generate a story with AI."""

    story_type: StoryType
    requirements: dict = Field(..., description="Story requirements (themes, characters, etc.)")
    session_id: Optional[str] = None


# Response schemas
class StoryResponse(BaseModel):
    """Story response."""

    id: UUID
    group_id: UUID
    created_by: UUID
    title: str
    story_type: StoryType
    story_text: str
    story_elements: dict
    status: StoryStatus
    finalized_at: Optional[datetime]
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class StoryListItem(BaseModel):
    """Story list item (summary)."""

    id: UUID
    title: str
    story_type: StoryType
    status: StoryStatus
    created_by: UUID
    created_at: datetime

    model_config = {"from_attributes": True}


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
    session_id: Optional[str] = None
    story_type: StoryType
    group_id: UUID


class ChatMessageResponse(BaseModel):
    """Chat message response from AI."""

    message: str
    session_id: str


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
