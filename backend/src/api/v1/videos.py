"""Video endpoints."""
from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ...database import get_db
from ...middleware.auth import get_current_active_user
from ...models import User, Video, WordSubmission, Blank, LearningSession
from ...models.enums import UserRole, VideoGenerationStatus
from ...schemas.video import (
    VideoResponse,
    VideoListResponse,
    VideoListItem,
    VideoStatusResponse,
    VideoGenerationRequest,
    VideoGenerationResponse,
    VideoRetryRequest,
    VideoRetryResponse,
    VideoDetailsResponse,
)
from ...schemas.submission import SubmissionResponse
from ...services.video_service import VideoService

router = APIRouter(tags=["videos"])


@router.get("/videos/{video_id}", response_model=VideoDetailsResponse)
async def get_video_details(
    video_id: UUID,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """
    Get detailed information about a specific video.

    Args:
        video_id: Video ID
        current_user: Current authenticated user
        db: Database session

    Returns:
        Detailed video information with context

    Raises:
        HTTPException: If video not found or access denied
    """
    video_service = VideoService()
    video = video_service.get_video(db, video_id)

    if not video:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Video {video_id} not found",
        )

    # Verify access - must be the Libber or Uncle Mat
    if current_user.role == UserRole.LIBBER.value and video.libber_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied to this video",
        )

    # Get related data for context
    submission = (
        db.query(WordSubmission)
        .filter(WordSubmission.id == video.word_submission_id)
        .first()
    )
    blank = db.query(Blank).filter(Blank.id == submission.blank_id).first() if submission else None
    session = (
        db.query(LearningSession)
        .filter(LearningSession.id == video.session_id)
        .first()
    )

    # Get story title if available
    story_title = None
    if blank and blank.madlib and blank.madlib.story:
        story_title = blank.madlib.story.title

    return VideoDetailsResponse(
        video=VideoResponse.model_validate(video),
        word=submission.word if submission else "",
        blank_type=blank.blank_type.value if blank else "",
        libber_display_name=current_user.display_name,
        session_number=session.session_number if session else 0,
        story_title=story_title,
    )


@router.get("/videos/{video_id}/status", response_model=VideoStatusResponse)
async def get_video_status(
    video_id: UUID,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """
    Get video generation status.

    Polls Runway Gen-3 for current status and updates database.

    Args:
        video_id: Video ID
        current_user: Current authenticated user
        db: Database session

    Returns:
        Current video generation status with progress

    Raises:
        HTTPException: If video not found or access denied
    """
    video_service = VideoService()
    video = video_service.get_video(db, video_id)

    if not video:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Video {video_id} not found",
        )

    # Verify access
    if current_user.role == UserRole.LIBBER.value and video.libber_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied to this video",
        )

    # Check status with Runway if video is in progress
    if video.status in (VideoGenerationStatus.PENDING, VideoGenerationStatus.PROCESSING):
        video = await video_service.check_video_status(db, video_id)

    # Calculate progress percentage
    progress = 0
    if video.status == VideoGenerationStatus.COMPLETED:
        progress = 100
    elif video.status == VideoGenerationStatus.PROCESSING:
        # Estimate progress based on processing time
        processing_duration = video.get_processing_duration()
        if processing_duration:
            # Assume ~120 seconds for 5-second video (conservative estimate)
            estimated_total = 120
            progress = min(int((processing_duration / estimated_total) * 100), 95)
        else:
            progress = 10  # Just started
    elif video.status == VideoGenerationStatus.FAILED:
        progress = 0
    # PENDING = 0

    # Estimate completion time
    estimated_completion_seconds = None
    if video.status == VideoGenerationStatus.PROCESSING:
        processing_duration = video.get_processing_duration() or 0
        # Estimate remaining time
        estimated_total = 120  # 2 minutes typical
        estimated_completion_seconds = max(estimated_total - processing_duration, 10)

    return VideoStatusResponse(
        id=video.id,
        status=video.status.value,
        progress=progress,
        cdn_url=video.cdn_url,
        error_message=video.error_message,
        estimated_completion_seconds=estimated_completion_seconds,
        processing_duration_seconds=video.get_processing_duration(),
    )


@router.get("/libbers/videos", response_model=VideoListResponse)
async def get_libber_videos(
    status: Optional[str] = None,
    limit: int = 50,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """
    Get all videos for the current Libber.

    Args:
        status: Optional filter by status (pending, processing, completed, failed)
        limit: Maximum number of videos to return (default: 50)
        current_user: Current authenticated user
        db: Database session

    Returns:
        List of videos for the Libber

    Raises:
        HTTPException: If user is not a Libber
    """
    # Verify user is a Libber
    if current_user.role != UserRole.LIBBER.value:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Libbers can access this endpoint",
        )

    # Parse status filter
    status_filter = None
    if status:
        try:
            status_filter = VideoGenerationStatus(status)
        except ValueError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid status: {status}. Must be one of: pending, processing, completed, failed",
            )

    # Get videos
    video_service = VideoService()
    videos = video_service.get_videos_for_libber(
        db,
        libber_id=current_user.id,
        limit=limit,
        status=status_filter,
    )

    return VideoListResponse(
        items=[VideoListItem.model_validate(v) for v in videos],
        total=len(videos),
    )


@router.post("/videos/{video_id}/retry", response_model=VideoRetryResponse)
async def retry_failed_video(
    video_id: UUID,
    retry_request: VideoRetryRequest,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """
    Retry a failed video generation.

    Args:
        video_id: Video ID
        retry_request: Retry request (empty)
        current_user: Current authenticated user
        db: Database session

    Returns:
        Updated video with retry initiated

    Raises:
        HTTPException: If video not found, access denied, or cannot be retried
    """
    video_service = VideoService()
    video = video_service.get_video(db, video_id)

    if not video:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Video {video_id} not found",
        )

    # Verify access - must be the Libber or Uncle Mat
    if current_user.role == UserRole.LIBBER.value and video.libber_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied to this video",
        )

    # Check if video can be retried
    if not video.can_retry():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Video cannot be retried (status: {video.status}, retries: {video.retry_count}/3)",
        )

    # Retry video generation
    try:
        video = await video_service.retry_failed_video(db, video_id)

        return VideoRetryResponse(
            video=VideoResponse.model_validate(video),
            message="Video generation retry initiated",
            retry_count=video.retry_count,
        )

    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
        )
