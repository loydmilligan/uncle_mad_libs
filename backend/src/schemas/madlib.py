"""Pydantic schemas for MadLib API endpoints."""
from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, Field

from ..models.enums import MadLibStatus, StoryType


class MadLibBase(BaseModel):
    """Base schema for MadLib."""

    pass


class MadLibCreateRequest(BaseModel):
    """Request to create a mad lib from a story."""

    story_id: UUID = Field(..., description="ID of the finalized story")
    group_id: UUID = Field(..., description="ID of the group")


class MadLibResponse(BaseModel):
    """Response schema for MadLib."""

    id: UUID
    story_id: UUID
    group_id: UUID
    submitted_by: UUID
    total_blanks: int
    blanks_completed: int
    status: MadLibStatus
    submitted_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

    # Nested story info
    story_title: Optional[str] = None
    story_type: Optional[StoryType] = None

    model_config = {"from_attributes": True}


class MadLibListItem(BaseModel):
    """List item schema for MadLib (minimal info)."""

    id: UUID
    story_id: UUID
    story_title: str
    story_type: StoryType
    total_blanks: int
    blanks_completed: int
    status: MadLibStatus
    submitted_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class MadLibListResponse(BaseModel):
    """Response schema for list of mad libs."""

    items: list[MadLibListItem]
    total: int
    page: int
    per_page: int


class MadLibSubmitRequest(BaseModel):
    """Request to submit a mad lib to Libbers."""

    pass  # No additional fields needed


class StoryAnalysisRequest(BaseModel):
    """Request to analyze a story for blank suggestions."""

    # Optional parameters for customization
    min_blanks: int = Field(default=10, ge=3, le=30, description="Minimum number of blanks")
    max_blanks: int = Field(default=20, ge=3, le=30, description="Maximum number of blanks")
    include_relational: bool = Field(
        default=True,
        description="Include relational blanks (rhyme, synonym, etc.)"
    )


class BlankSuggestion(BaseModel):
    """A verified blank suggestion from story analysis with exact character positions."""

    # Unique identifier
    id: str = Field(..., description="Unique blank ID (blank-{word_index})")

    # Verified position fields
    word_index: int = Field(..., alias="wordIndex", description="Word index in tokenized story")
    char_start: int = Field(..., alias="charStart", description="Character start position")
    char_end: int = Field(..., alias="charEnd", description="Character end position")

    # Word info
    original_word: str = Field(..., alias="originalWord", description="The word to replace")
    blank_type: str = Field(..., alias="blankType", description="Type of blank")

    # Context (for display)
    context_before: str = Field(default="", alias="contextBefore", description="Text before the blank")
    context_after: str = Field(default="", alias="contextAfter", description="Text after the blank")

    # Educational content
    hint: Optional[str] = Field(None, description="Hint for Libbers")
    reference_word: Optional[str] = Field(
        None,
        alias="referenceWord",
        description="Reference word for relational blanks"
    )
    reference_word_index: Optional[int] = Field(
        None,
        alias="referenceWordIndex",
        description="Word index of reference word"
    )

    # Verification metadata
    confidence: float = Field(default=1.0, description="Match confidence (0-1)")

    model_config = {"populate_by_name": True}


class StoryAnalysisResponse(BaseModel):
    """Response from story analysis."""

    story_id: UUID
    story_title: str
    suggestions: list[BlankSuggestion]
    total_suggestions: int
    relational_count: int = Field(..., description="Number of relational blanks")
    traditional_count: int = Field(..., description="Number of traditional POS blanks")
