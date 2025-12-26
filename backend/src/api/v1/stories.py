"""Story API endpoints."""
from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from ...database import get_db
from ...middleware.auth import get_current_active_user
from ...middleware.rbac import require_uncle_mat
from ...models.user import User
from ...models.enums import StoryStatus, StoryType
from ...schemas.story import (
    StoryCreateRequest,
    StoryUpdateRequest,
    StoryResponse,
    StoryListResponse,
    StoryListItem,
)
from ...services.story_service import story_service
from ...services.validation_service import validation_service

router = APIRouter(prefix="/stories", tags=["stories"])


@router.post("", response_model=StoryResponse, status_code=status.HTTP_201_CREATED)
async def create_story(
    story_data: StoryCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_uncle_mat),
):
    """
    Create a new story (Uncle Mat only).

    Args:
        story_data: Story creation data
        db: Database session
        current_user: Current authenticated user

    Returns:
        Created story

    Raises:
        HTTPException: If validation fails
    """
    # Validate story
    story_elements = story_data.story_elements.model_dump() if story_data.story_elements else {}

    is_valid, errors = validation_service.validate_complete_story(
        story_data.title,
        story_data.story_text,
        story_elements,
    )

    if not is_valid:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"message": "Story validation failed", "errors": errors},
        )

    # Create story
    story = story_service.create_story(
        db=db,
        group_id=story_data.group_id,
        created_by=current_user.id,
        title=story_data.title,
        story_type=story_data.story_type,
        story_text=story_data.story_text,
        story_elements=story_elements,
    )

    return story


@router.get("/{story_id}", response_model=StoryResponse)
async def get_story(
    story_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """
    Get a story by ID.

    Args:
        story_id: Story ID
        db: Database session
        current_user: Current authenticated user

    Returns:
        Story details

    Raises:
        HTTPException: If story not found
    """
    story = story_service.get_story(db, story_id)

    if not story:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Story not found",
        )

    return story


@router.put("/{story_id}", response_model=StoryResponse)
async def update_story(
    story_id: UUID,
    update_data: StoryUpdateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_uncle_mat),
):
    """
    Update a story (Uncle Mat only, draft stories only).

    Args:
        story_id: Story ID
        update_data: Update data
        db: Database session
        current_user: Current authenticated user

    Returns:
        Updated story

    Raises:
        HTTPException: If story not found or cannot be edited
    """
    # Get story and check ownership
    story = story_service.get_story(db, story_id)

    if not story:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Story not found",
        )

    if story.created_by != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only edit your own stories",
        )

    # Validate updates if provided
    if update_data.title or update_data.story_text or update_data.story_elements:
        title = update_data.title or story.title
        text = update_data.story_text or story.story_text
        elements = update_data.story_elements.model_dump() if update_data.story_elements else story.story_elements

        is_valid, errors = validation_service.validate_complete_story(title, text, elements)
        if not is_valid:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail={"message": "Story validation failed", "errors": errors},
            )

    # Update story
    try:
        updated_story = story_service.update_story(
            db=db,
            story_id=story_id,
            title=update_data.title,
            story_text=update_data.story_text,
            story_elements=update_data.story_elements.model_dump() if update_data.story_elements else None,
        )

        if not updated_story:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to update story",
            )

        return updated_story
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
        )


@router.post("/{story_id}/finalize", response_model=StoryResponse)
async def finalize_story(
    story_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_uncle_mat),
):
    """
    Finalize a story (mark as ready for madlibization).

    Args:
        story_id: Story ID
        db: Database session
        current_user: Current authenticated user

    Returns:
        Finalized story

    Raises:
        HTTPException: If story not found or cannot be finalized
    """
    # Get story and check ownership
    story = story_service.get_story(db, story_id)

    if not story:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Story not found",
        )

    if story.created_by != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only finalize your own stories",
        )

    # Finalize story
    try:
        finalized_story = story_service.finalize_story(db, story_id)

        if not finalized_story:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to finalize story",
            )

        return finalized_story
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
        )


@router.get("/drafts", response_model=StoryListResponse)
async def list_draft_stories(
    group_id: Optional[UUID] = Query(None, description="Filter by group"),
    page: int = Query(1, ge=1, description="Page number"),
    per_page: int = Query(50, ge=1, le=100, description="Items per page"),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_uncle_mat),
):
    """
    List draft stories for the current Uncle Mat.

    Args:
        group_id: Filter by group
        page: Page number
        per_page: Items per page
        db: Database session
        current_user: Current authenticated user (Uncle Mat)

    Returns:
        Paginated list of draft stories created by current user
    """
    offset = (page - 1) * per_page

    stories, total = story_service.search_stories(
        db=db,
        user_id=current_user.id,  # Only user's own stories
        status=StoryStatus.DRAFT,  # Only drafts
        group_id=group_id,
        limit=per_page,
        offset=offset,
    )

    return StoryListResponse(
        items=[StoryListItem.model_validate(s) for s in stories],
        total=total,
        page=page,
        per_page=per_page,
    )


@router.get("", response_model=StoryListResponse)
async def list_stories(
    group_id: Optional[UUID] = Query(None, description="Filter by group"),
    status: Optional[StoryStatus] = Query(None, description="Filter by status"),
    story_type: Optional[StoryType] = Query(None, description="Filter by type"),
    search: Optional[str] = Query(None, description="Search in title"),
    page: int = Query(1, ge=1, description="Page number"),
    per_page: int = Query(50, ge=1, le=100, description="Items per page"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """
    List stories with filters and pagination.

    Args:
        group_id: Filter by group
        status: Filter by status
        story_type: Filter by story type
        search: Search query for title
        page: Page number
        per_page: Items per page
        db: Database session
        current_user: Current authenticated user

    Returns:
        Paginated list of stories
    """
    offset = (page - 1) * per_page

    stories, total = story_service.search_stories(
        db=db,
        search_query=search,
        group_id=group_id,
        status=status,
        story_type=story_type,
        limit=per_page,
        offset=offset,
    )

    return StoryListResponse(
        items=[StoryListItem.model_validate(s) for s in stories],
        total=total,
        page=page,
        per_page=per_page,
    )
