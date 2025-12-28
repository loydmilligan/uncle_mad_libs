"""Feedback message endpoints."""
import logging
from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session

from ...database import get_db
from ...middleware.auth import get_current_active_user
from ...models.user import User
from ...models.enums import UserRole
from ...schemas.feedback import (
    FeedbackMessageCreate,
    FeedbackMessageResponse,
    FeedbackListResponse,
    FeedbackMarkReadRequest,
    FeedbackMarkReadResponse,
)
from ...services.feedback_service import FeedbackService

logger = logging.getLogger(__name__)

router = APIRouter(tags=["feedback"])


@router.post("/submissions/{submission_id}/feedback", response_model=FeedbackMessageResponse)
async def send_feedback(
    submission_id: UUID,
    feedback_data: FeedbackMessageCreate,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """
    Send feedback to a Libber about their submission.

    Args:
        submission_id: Word submission ID
        feedback_data: Feedback message data
        current_user: Current authenticated Uncle Mat
        db: Database session

    Returns:
        Created feedback message

    Raises:
        HTTPException: If unauthorized or invalid
    """
    # Verify user is Uncle Mat
    if current_user.role != UserRole.UNCLE_MAT.value:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Uncle Mats can send feedback",
        )

    # Verify submission_id matches
    if feedback_data.submission_id != submission_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Submission ID mismatch",
        )

    try:
        feedback = FeedbackService.send_feedback(
            db=db,
            submission_id=submission_id,
            uncle_mat_id=current_user.id,
            encouragement_type=feedback_data.encouragement_type,
            message=feedback_data.message,
        )

        # Load relationships for response
        db.refresh(feedback)

        return FeedbackMessageResponse.model_validate(feedback)

    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
        )


@router.get("/libbers/feedback", response_model=FeedbackListResponse)
async def get_libber_feedback(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
    unread_only: bool = Query(False, description="Only return unread messages"),
    limit: int = Query(50, ge=1, le=100, description="Maximum messages to return"),
    offset: int = Query(0, ge=0, description="Pagination offset"),
):
    """
    Get all feedback messages for the current Libber.

    Args:
        current_user: Current authenticated Libber
        db: Database session
        unread_only: Only return unread messages
        limit: Maximum number of messages to return
        offset: Pagination offset

    Returns:
        List of feedback messages with counts

    Raises:
        HTTPException: If unauthorized
    """
    # Verify user is Libber
    if current_user.role != UserRole.LIBBER.value:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Libbers can view their feedback",
        )

    # Get feedback messages
    feedback_list = FeedbackService.get_libber_feedback(
        db=db,
        libber_id=current_user.id,
        unread_only=unread_only,
        limit=limit,
        offset=offset,
    )

    # Get unread count
    unread_count = FeedbackService.get_unread_count(
        db=db,
        libber_id=current_user.id,
    )

    # Get total count (without unread filter)
    from ...models import FeedbackMessage

    total = (
        db.query(FeedbackMessage)
        .filter(FeedbackMessage.libber_id == current_user.id)
        .count()
    )

    return FeedbackListResponse(
        feedback=[FeedbackMessageResponse.model_validate(f) for f in feedback_list],
        total=total,
        unread_count=unread_count,
    )


@router.post("/feedback/{feedback_id}/read", response_model=FeedbackMessageResponse)
async def mark_feedback_as_read(
    feedback_id: UUID,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """
    Mark a feedback message as read.

    Args:
        feedback_id: Feedback message ID
        current_user: Current authenticated Libber
        db: Database session

    Returns:
        Updated feedback message

    Raises:
        HTTPException: If unauthorized or not found
    """
    # Verify user is Libber
    if current_user.role != UserRole.LIBBER.value:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Libbers can mark feedback as read",
        )

    try:
        feedback = FeedbackService.mark_as_read(
            db=db,
            feedback_id=feedback_id,
            libber_id=current_user.id,
        )

        return FeedbackMessageResponse.model_validate(feedback)

    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(e),
        )


@router.post("/libbers/feedback/read-all", response_model=FeedbackMarkReadResponse)
async def mark_all_feedback_as_read(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """
    Mark all unread feedback messages as read for the current Libber.

    Args:
        current_user: Current authenticated Libber
        db: Database session

    Returns:
        Number of messages marked as read

    Raises:
        HTTPException: If unauthorized
    """
    # Verify user is Libber
    if current_user.role != UserRole.LIBBER.value:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Libbers can mark feedback as read",
        )

    count = FeedbackService.mark_all_as_read(
        db=db,
        libber_id=current_user.id,
    )

    return FeedbackMarkReadResponse(
        marked_count=count,
        message=f"Marked {count} messages as read",
    )


@router.get("/submissions/{submission_id}/feedback", response_model=list[FeedbackMessageResponse])
async def get_submission_feedback(
    submission_id: UUID,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """
    Get all feedback for a specific submission.

    Args:
        submission_id: Word submission ID
        current_user: Current authenticated user
        db: Database session

    Returns:
        List of feedback messages

    Raises:
        HTTPException: If unauthorized
    """
    # Both Uncle Mats and Libbers can view feedback for a submission
    # (Uncle Mat to see what they sent, Libber to see their feedback)

    feedback_list = FeedbackService.get_feedback_by_submission(
        db=db,
        submission_id=submission_id,
    )

    # Filter based on role
    if current_user.role == UserRole.LIBBER.value:
        # Libbers can only see feedback sent to them
        feedback_list = [
            f for f in feedback_list if f.libber_id == current_user.id
        ]
    elif current_user.role == UserRole.UNCLE_MAT.value:
        # Uncle Mats can see all feedback (to review what they or others sent)
        pass

    return [FeedbackMessageResponse.model_validate(f) for f in feedback_list]


@router.delete("/feedback/{feedback_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_feedback(
    feedback_id: UUID,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """
    Delete a feedback message (only by the Uncle Mat who sent it).

    Args:
        feedback_id: Feedback message ID
        current_user: Current authenticated Uncle Mat
        db: Database session

    Raises:
        HTTPException: If unauthorized or not found
    """
    # Verify user is Uncle Mat
    if current_user.role != UserRole.UNCLE_MAT.value:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Uncle Mats can delete feedback",
        )

    try:
        FeedbackService.delete_feedback(
            db=db,
            feedback_id=feedback_id,
            uncle_mat_id=current_user.id,
        )

    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(e),
        )
