"""
Mad Lib API endpoints for story madlibization.

Handles analysis, creation, and management of mad libs with educational blanks.
"""
import logging
from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from ...database import get_db
from ...middleware.auth import get_current_active_user
from ...middleware.rbac import require_uncle_mat
from ...models import User, Story, MadLib
from ...models.enums import MadLibStatus, StoryStatus, BlankType
from ...schemas.madlib import (
    MadLibCreateRequest,
    MadLibResponse,
    MadLibListResponse,
    MadLibListItem,
    StoryAnalysisRequest,
    StoryAnalysisResponse,
    BlankSuggestion,
)
from ...schemas.blank import (
    BlanksUpdateRequest,
    BlanksUpdateResponse,
)
from ...services.madlib_service import MadLibService
from ...services.story_service import StoryService
from ...services.blank_suggestion_service import BlankSuggestionService

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/madlibs", tags=["madlibs"])


@router.post("/stories/{story_id}/analyze", response_model=StoryAnalysisResponse)
async def analyze_story_for_madlib(
    story_id: UUID,
    request: StoryAnalysisRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_uncle_mat),
):
    """
    Analyze a story to suggest blank positions using AI.

    This endpoint uses Claude AI to identify potential blank positions,
    including both traditional parts of speech and relational blanks
    (rhyme, homophone, synonym, antonym).

    Args:
        story_id: ID of the story to analyze
        request: Analysis parameters
        db: Database session
        current_user: Current authenticated user (Uncle Mat)

    Returns:
        Analysis results with blank suggestions

    Raises:
        HTTPException: If story not found or not finalized
    """
    # Get story
    story = StoryService.get_story(db, story_id)
    if not story:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Story not found",
        )

    # Check ownership
    if story.created_by != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only analyze your own stories",
        )

    # Check story is finalized
    if not story.is_finalized():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Can only analyze finalized stories",
        )

    # Analyze story
    try:
        suggestions = await MadLibService.analyze_story_for_blanks(story)

        # Filter by min/max blanks
        if len(suggestions) > request.max_blanks:
            suggestions = suggestions[:request.max_blanks]

        # Count relational vs traditional
        relational_types = {BlankType.RHYME.value, BlankType.HOMOPHONE.value,
                           BlankType.SYNONYM.value, BlankType.ANTONYM.value}
        relational_count = sum(
            1 for s in suggestions if s.get('blank_type') in relational_types
        )
        traditional_count = len(suggestions) - relational_count

        # Convert to response format
        blank_suggestions = [BlankSuggestion(**s) for s in suggestions]

        return StoryAnalysisResponse(
            story_id=story.id,
            story_title=story.title,
            suggestions=blank_suggestions,
            total_suggestions=len(suggestions),
            relational_count=relational_count,
            traditional_count=traditional_count,
        )

    except Exception as e:
        logger.error(f"Error analyzing story {story_id}: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to analyze story: {str(e)}",
        )


@router.post("", response_model=MadLibResponse, status_code=status.HTTP_201_CREATED)
async def create_madlib(
    madlib_data: MadLibCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_uncle_mat),
):
    """
    Create a new mad lib from a finalized story.

    Args:
        madlib_data: Mad lib creation data
        db: Database session
        current_user: Current authenticated user (Uncle Mat)

    Returns:
        Created MadLib

    Raises:
        HTTPException: If story not found, not finalized, or mad lib already exists
    """
    try:
        madlib = MadLibService.create_madlib(
            db=db,
            story_id=madlib_data.story_id,
            group_id=madlib_data.group_id,
            submitted_by=current_user.id,
        )

        # Include story info in response
        response = MadLibResponse.model_validate(madlib)
        response.story_title = madlib.story.title
        response.story_type = madlib.story.story_type

        logger.info(f"Created mad lib {madlib.id} for story {madlib_data.story_id}")
        return response

    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
        )


@router.get("/{madlib_id}", response_model=MadLibResponse)
async def get_madlib(
    madlib_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """
    Get a mad lib by ID.

    Args:
        madlib_id: Mad lib ID
        db: Database session
        current_user: Current authenticated user

    Returns:
        MadLib details

    Raises:
        HTTPException: If mad lib not found
    """
    madlib = MadLibService.get_madlib(db, madlib_id)

    if not madlib:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Mad lib not found",
        )

    # Include story info
    response = MadLibResponse.model_validate(madlib)
    response.story_title = madlib.story.title
    response.story_type = madlib.story.story_type

    return response


@router.put("/{madlib_id}/blanks", response_model=BlanksUpdateResponse)
async def update_madlib_blanks(
    madlib_id: UUID,
    blanks_data: BlanksUpdateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_uncle_mat),
):
    """
    Update blanks for a mad lib.

    Creates new blanks from the provided list. This is typically called
    after analyzing a story to apply the AI-suggested blanks.

    Args:
        madlib_id: Mad lib ID
        blanks_data: List of blanks to create
        db: Database session
        current_user: Current authenticated user (Uncle Mat)

    Returns:
        Update summary with counts and errors

    Raises:
        HTTPException: If mad lib not found, not owned by user, or not editable
    """
    # Get mad lib
    madlib = MadLibService.get_madlib(db, madlib_id)
    if not madlib:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Mad lib not found",
        )

    # Check ownership
    if madlib.submitted_by != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only update your own mad libs",
        )

    # Check if editable
    if not madlib.can_edit():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Can only update draft mad libs",
        )

    # Convert request blanks to suggestion format
    suggestions = []
    for blank_req in blanks_data.blanks:
        suggestion = {
            'position': blank_req.position_in_story,
            'original_word': blank_req.original_word,
            'blank_type': blank_req.blank_type.value,
            'context_before': blank_req.context_before,
            'context_after': blank_req.context_after,
            'hint': blank_req.hint,
            'reference_word': blank_req.reference_word,
            'reference_position': blank_req.reference_position,
        }
        suggestions.append(suggestion)

    # Delete existing blanks (if updating)
    for blank in madlib.blanks:
        db.delete(blank)
    db.flush()

    # Create new blanks
    created_blanks, errors = BlankSuggestionService.create_blanks_from_suggestions(
        db, madlib, suggestions
    )

    logger.info(
        f"Updated blanks for madlib {madlib_id}: "
        f"{len(created_blanks)} created, {len(errors)} errors"
    )

    return BlanksUpdateResponse(
        created=len(created_blanks),
        updated=0,  # We delete and recreate, so no updates
        errors=errors,
        total_blanks=len(created_blanks),
    )


@router.post("/{madlib_id}/submit", response_model=MadLibResponse)
async def submit_madlib(
    madlib_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_uncle_mat),
):
    """
    Submit a mad lib to make it available to Libbers.

    Validates that the mad lib has at least 3 blanks before submission.

    Args:
        madlib_id: Mad lib ID
        db: Database session
        current_user: Current authenticated user (Uncle Mat)

    Returns:
        Updated MadLib

    Raises:
        HTTPException: If mad lib not found, insufficient blanks, or not owned by user
    """
    # Get mad lib
    madlib = MadLibService.get_madlib(db, madlib_id)
    if not madlib:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Mad lib not found",
        )

    # Check ownership
    if madlib.submitted_by != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only submit your own mad libs",
        )

    # Submit
    try:
        madlib = await MadLibService.submit_madlib(db, madlib_id)

        response = MadLibResponse.model_validate(madlib)
        response.story_title = madlib.story.title
        response.story_type = madlib.story.story_type

        logger.info(f"Submitted mad lib {madlib_id}")
        return response

    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
        )


@router.get("", response_model=MadLibListResponse)
async def list_madlibs(
    group_id: Optional[UUID] = Query(None, description="Filter by group"),
    status: Optional[MadLibStatus] = Query(None, description="Filter by status"),
    page: int = Query(1, ge=1, description="Page number"),
    per_page: int = Query(50, ge=1, le=100, description="Items per page"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """
    List mad libs with filters and pagination.

    Args:
        group_id: Filter by group
        status: Filter by status
        page: Page number
        per_page: Items per page
        db: Database session
        current_user: Current authenticated user

    Returns:
        Paginated list of mad libs
    """
    offset = (page - 1) * per_page

    madlibs, total = MadLibService.list_madlibs(
        db=db,
        group_id=group_id,
        status=status,
        limit=per_page,
        offset=offset,
    )

    # Convert to list items with story info
    items = []
    for madlib in madlibs:
        item = MadLibListItem(
            id=madlib.id,
            story_id=madlib.story_id,
            story_title=madlib.story.title,
            story_type=madlib.story.story_type,
            total_blanks=madlib.total_blanks,
            blanks_completed=madlib.blanks_completed,
            status=madlib.status,
            submitted_at=madlib.submitted_at,
            created_at=madlib.created_at,
            updated_at=madlib.updated_at,
        )
        items.append(item)

    return MadLibListResponse(
        items=items,
        total=total,
        page=page,
        per_page=per_page,
    )
