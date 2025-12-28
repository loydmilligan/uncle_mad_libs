"""Submission review and selection endpoints for Uncle Mats."""
import logging
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ...database import get_db
from ...middleware.auth import get_current_active_user
from ...models.user import User
from ...models.enums import UserRole
from ...schemas.feedback import (
    MadLibSubmissionsResponse,
    BlankSubmissionsResponse,
    SelectFinalWordRequest,
    SelectFinalWordResponse,
    ClearSelectionResponse,
    CombineSubmissionsRequest,
    CombineSubmissionsResponse,
    SubmissionStatistics,
    CustomWordRequest,
    CustomWordResponse,
)
from ...services.review_service import ReviewService
from ...services.selection_service import SelectionService
from ...services.combination_service import CombinationService

logger = logging.getLogger(__name__)

router = APIRouter(tags=["submissions"])


@router.get("/madlibs/{madlib_id}/submissions", response_model=MadLibSubmissionsResponse)
async def get_madlib_submissions(
    madlib_id: UUID,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """
    Get all word submissions for a mad lib, grouped by blank.

    Args:
        madlib_id: Mad lib ID
        current_user: Current authenticated Uncle Mat
        db: Database session

    Returns:
        List of blanks with their submissions

    Raises:
        HTTPException: If unauthorized or not found
    """
    # Verify user is Uncle Mat
    if current_user.role != UserRole.UNCLE_MAT.value:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Uncle Mats can review submissions",
        )

    try:
        blanks = ReviewService.get_madlib_submissions(
            db=db,
            madlib_id=madlib_id,
            uncle_mat_id=current_user.id,
        )

        # Get statistics
        stats = ReviewService.get_submission_statistics(db, madlib_id)

        return MadLibSubmissionsResponse(
            madlib_id=madlib_id,
            blanks=blanks,
            total_blanks=stats["total_blanks"],
            total_submissions=stats["total_submissions"],
        )

    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(e),
        )


@router.get("/blanks/{blank_id}/submissions", response_model=BlankSubmissionsResponse)
async def get_blank_submissions(
    blank_id: UUID,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """
    Get all submissions for a specific blank with detailed information.

    Args:
        blank_id: Blank ID
        current_user: Current authenticated Uncle Mat
        db: Database session

    Returns:
        Blank with submissions and metadata

    Raises:
        HTTPException: If unauthorized or not found
    """
    # Verify user is Uncle Mat
    if current_user.role != UserRole.UNCLE_MAT.value:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Uncle Mats can review submissions",
        )

    try:
        result = ReviewService.get_blank_submissions(
            db=db,
            blank_id=blank_id,
            uncle_mat_id=current_user.id,
        )

        return BlankSubmissionsResponse(**result)

    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(e),
        )


@router.post("/blanks/{blank_id}/select", response_model=SelectFinalWordResponse)
async def select_final_word(
    blank_id: UUID,
    request: SelectFinalWordRequest,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """
    Select a submission as the final word for a blank.

    Args:
        blank_id: Blank ID
        request: Selection request with submission ID
        current_user: Current authenticated Uncle Mat
        db: Database session

    Returns:
        Selected submission confirmation

    Raises:
        HTTPException: If unauthorized or invalid
    """
    # Verify user is Uncle Mat
    if current_user.role != UserRole.UNCLE_MAT.value:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Uncle Mats can select final words",
        )

    try:
        submission = SelectionService.select_final_word(
            db=db,
            blank_id=blank_id,
            submission_id=request.submission_id,
            uncle_mat_id=current_user.id,
        )

        return SelectFinalWordResponse(
            submission_id=submission.id,
            word=submission.word,
            blank_id=blank_id,
            message=f"Selected '{submission.word}' as final word",
        )

    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
        )


@router.delete("/blanks/{blank_id}/select", response_model=ClearSelectionResponse)
async def clear_final_selection(
    blank_id: UUID,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """
    Clear the final selection for a blank.

    Args:
        blank_id: Blank ID
        current_user: Current authenticated Uncle Mat
        db: Database session

    Returns:
        Confirmation message

    Raises:
        HTTPException: If unauthorized
    """
    # Verify user is Uncle Mat
    if current_user.role != UserRole.UNCLE_MAT.value:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Uncle Mats can clear selections",
        )

    try:
        SelectionService.clear_final_selection(
            db=db,
            blank_id=blank_id,
            uncle_mat_id=current_user.id,
        )

        return ClearSelectionResponse(
            blank_id=blank_id,
            message="Final selection cleared",
        )

    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
        )


@router.post("/blanks/{blank_id}/combine", response_model=CombineSubmissionsResponse)
async def combine_submissions(
    blank_id: UUID,
    request: CombineSubmissionsRequest,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
    combination_service: CombinationService = Depends(lambda: CombinationService()),
):
    """
    Combine multiple submissions into a creative final word.

    Args:
        blank_id: Blank ID
        request: Combination request with submission IDs
        current_user: Current authenticated Uncle Mat
        db: Database session
        combination_service: Combination service

    Returns:
        Combined submission

    Raises:
        HTTPException: If unauthorized or invalid
    """
    # Verify user is Uncle Mat
    if current_user.role != UserRole.UNCLE_MAT.value:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Uncle Mats can combine submissions",
        )

    try:
        # Get original words before combining
        from ...models import WordSubmission

        original_submissions = (
            db.query(WordSubmission)
            .filter(WordSubmission.id.in_(request.submission_ids))
            .all()
        )
        original_words = [sub.word for sub in original_submissions]

        # Combine submissions
        combined = await combination_service.combine_submissions(
            db=db,
            blank_id=blank_id,
            submission_ids=request.submission_ids,
            uncle_mat_id=current_user.id,
        )

        return CombineSubmissionsResponse(
            submission_id=combined.id,
            combined_word=combined.word,
            original_words=original_words,
            blank_id=blank_id,
            message=f"Combined {len(original_words)} submissions into '{combined.word}'",
        )

    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
        )


@router.get("/madlibs/{madlib_id}/statistics", response_model=SubmissionStatistics)
async def get_submission_statistics(
    madlib_id: UUID,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """
    Get submission statistics for a mad lib.

    Args:
        madlib_id: Mad lib ID
        current_user: Current authenticated Uncle Mat
        db: Database session

    Returns:
        Submission statistics

    Raises:
        HTTPException: If unauthorized
    """
    # Verify user is Uncle Mat
    if current_user.role != UserRole.UNCLE_MAT.value:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Uncle Mats can view statistics",
        )

    stats = ReviewService.get_submission_statistics(db, madlib_id)

    return SubmissionStatistics(**stats)


@router.post("/blanks/{blank_id}/custom", response_model=CustomWordResponse)
async def create_custom_word(
    blank_id: UUID,
    request: CustomWordRequest,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """
    Create a custom word submission for Uncle Mat.

    Uncle Mats can create custom words by:
    - Typing a completely new word
    - Manually combining Libber submissions
    - Editing an existing submission

    This creates a new submission marked as is_final_selection=True
    and triggers video generation.

    Args:
        blank_id: Blank ID
        request: Custom word request
        current_user: Current authenticated Uncle Mat
        db: Database session

    Returns:
        Custom word submission details

    Raises:
        HTTPException: If unauthorized or blank not found
    """
    from ..models import Blank, MadLib, WordSubmission, Video
    from ..models.enums import ModerationStatus, VideoGenerationStatus, InputMethod
    from ..services.video_prompt_service import VideoPromptService
    from ..workers.video_tasks import generate_video_for_custom_word
    from datetime import datetime

    # Verify user is Uncle Mat
    if current_user.role != UserRole.UNCLE_MAT.value:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Uncle Mats can create custom words",
        )

    # Get blank and verify authorization
    blank = db.query(Blank).filter(Blank.id == blank_id).first()
    if not blank:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Blank {blank_id} not found",
        )

    # Check authorization via mad lib -> story -> creator
    madlib = db.query(MadLib).filter(MadLib.id == blank.madlib_id).first()
    if not madlib or madlib.story.created_by != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Unauthorized to create custom word for this blank",
        )

    # Clear any existing final selections
    db.query(WordSubmission).filter(
        WordSubmission.blank_id == blank_id,
        WordSubmission.is_final_selection == True,
    ).update(
        {"is_final_selection": False},
        synchronize_session=False,
    )

    # Create custom word submission
    # Note: For custom words, libber_id and session_id will be NULL
    # This is intentional - these are Uncle Mat's words, not Libber submissions
    custom_submission = WordSubmission(
        blank_id=blank_id,
        word=request.word,
        input_method=InputMethod.CUSTOM,  # Assuming this enum exists
        moderation_status=ModerationStatus.APPROVED,  # Auto-approve Uncle Mat words
        is_final_selection=True,
        reviewed_at=datetime.utcnow(),
        submitted_at=datetime.utcnow(),
    )

    db.add(custom_submission)
    db.flush()  # Get the ID

    # Generate video prompt
    prompt = VideoPromptService.generate_prompt_for_custom_word(
        db=db,
        word=request.word,
        blank=blank,
    )

    # Create video record
    video = Video(
        word_submission_id=custom_submission.id,
        prompt=prompt,
        status=VideoGenerationStatus.PENDING,
        libber_id=current_user.id,  # Uncle Mat is the creator
    )

    db.add(video)
    db.commit()
    db.refresh(custom_submission)
    db.refresh(video)

    # Queue video generation task
    generate_video_for_custom_word.apply_async(
        args=[str(video.id)],
        countdown=2,  # Start after 2 seconds
    )

    return CustomWordResponse(
        submission_id=custom_submission.id,
        word=custom_submission.word,
        blank_id=blank_id,
        video_id=video.id,
        message=f"Custom word '{request.word}' created and video generation queued",
    )
