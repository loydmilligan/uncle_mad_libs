"""Pydantic schemas for Blank API endpoints."""
from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, Field

from ..models.enums import BlankType, BlankStatus


class BlankBase(BaseModel):
    """Base schema for Blank."""

    position_in_story: int = Field(..., ge=0, description="Word position in story")
    blank_type: BlankType
    original_word: str = Field(..., min_length=1, max_length=100)
    hint: Optional[str] = None
    reference_word: Optional[str] = Field(None, max_length=100)
    reference_position: Optional[int] = Field(None, ge=0)


class BlankCreateRequest(BlankBase):
    """Request to create a blank."""

    context_before: str = Field(default="", max_length=50)
    context_after: str = Field(default="", max_length=50)


class BlankUpdateRequest(BaseModel):
    """Request to update a blank."""

    hint: Optional[str] = None
    blank_type: Optional[BlankType] = None


class EducationalContent(BaseModel):
    """Educational content for a blank."""

    definition: str
    examples: list[str]
    reference_word: Optional[str] = None
    mini_game_type: Optional[str] = None
    mini_game_data: dict = Field(default_factory=dict)


class BlankResponse(BaseModel):
    """Response schema for Blank."""

    id: UUID
    mad_lib_id: UUID
    position_in_story: int
    context_before: str
    context_after: str
    blank_type: BlankType
    original_word: str
    hint: Optional[str]
    reference_word: Optional[str]
    reference_position: Optional[int]
    educational_content: dict
    final_word_submission_id: Optional[UUID]
    status: BlankStatus
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class BlankListItem(BaseModel):
    """List item schema for Blank (minimal info)."""

    id: UUID
    position_in_story: int
    blank_type: BlankType
    original_word: str
    hint: Optional[str]
    reference_word: Optional[str]
    status: BlankStatus

    model_config = {"from_attributes": True}


class BlanksUpdateRequest(BaseModel):
    """Request to update multiple blanks."""

    blanks: list[BlankCreateRequest] = Field(
        ...,
        description="List of blanks to create/update"
    )


class BlanksUpdateResponse(BaseModel):
    """Response after updating blanks."""

    created: int = Field(..., description="Number of blanks created")
    updated: int = Field(..., description="Number of blanks updated")
    errors: list[str] = Field(default_factory=list, description="Error messages")
    total_blanks: int = Field(..., description="Total blanks in mad lib")


class BlankValidationRequest(BaseModel):
    """Request to validate a word submission."""

    word: str = Field(..., min_length=1, max_length=100, description="Submitted word")


class BlankValidationResponse(BaseModel):
    """Response from blank validation."""

    is_valid: bool
    feedback: str
    suggestions: list[str] = Field(default_factory=list)
