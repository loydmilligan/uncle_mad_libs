"""Learning session endpoints."""
import logging
from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File

logger = logging.getLogger(__name__)
from sqlalchemy.orm import Session

from ...database import get_db
from ...middleware.auth import get_current_active_user
from ...models.user import User
from ...models.enums import UserRole
from ...schemas.session import (
    SessionResponse,
    SessionSummary,
    SessionCompleteRequest,
    SessionCompleteResponse,
)
from ...schemas.activity import (
    ActivityListResponse,
    ActivityResponse,
)
from ...schemas.submission import (
    SubmissionTextCreate,
    SubmissionTextResponse,
    SubmissionVoiceResponse,
)
from ...services.session_service import SessionService
from ...services.activity_service import ActivityService
from ...services.submission_service import SubmissionService
from ...services.session_completion_service import SessionCompletionService
from ...services.video_service import VideoService
from ...workers.video_tasks import generate_video_for_submission
from ...services.moderation_service import ModerationService

router = APIRouter(tags=["sessions"])


@router.get("/libbers/sessions/next", response_model=Optional[SessionResponse])
async def get_next_session(
    mad_lib_id: Optional[UUID] = None,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Get the next pending session for the current Libber.

    Returns the oldest pending session, optionally filtered by mad_lib_id.

    Args:
        mad_lib_id: Optional filter by Mad Lib ID
        current_user: Current authenticated user
        db: Database session

    Returns:
        Next pending session or None if no sessions available

    Raises:
        HTTPException: If user is not a Libber
    """
    # Verify user is a Libber
    if current_user.role != UserRole.LIBBER.value:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Libbers can access learning sessions",
        )

    # Get next session
    session = SessionService.get_next_session_for_libber(
        db=db,
        libber_id=current_user.id,
        mad_lib_id=mad_lib_id,
    )

    if not session:
        return None

    return SessionResponse.model_validate(session)


@router.get("/sessions/{session_id}", response_model=SessionSummary)
async def get_session_details(
    session_id: UUID,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Get detailed session information with progress summary.

    Args:
        session_id: Learning session ID
        current_user: Current authenticated user
        db: Database session

    Returns:
        Session summary with progress details

    Raises:
        HTTPException: If session not found or access denied
    """
    try:
        summary = SessionCompletionService.get_session_summary(db, session_id)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(e),
        )

    # Verify access - session must belong to current user (if Libber)
    # or any session (if Uncle Mat)
    if current_user.role == UserRole.LIBBER.value:
        session = SessionService.get_session(db, session_id)
        if not session or session.libber_id != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied to this session",
            )

    return SessionSummary(**summary)


@router.get("/sessions/{session_id}/activities", response_model=ActivityListResponse)
async def get_session_activities(
    session_id: UUID,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Get all learning activities for a session.

    Args:
        session_id: Learning session ID
        current_user: Current authenticated user
        db: Database session

    Returns:
        List of learning activities

    Raises:
        HTTPException: If session not found or access denied
    """
    # Verify session exists and access
    session = SessionService.get_session(db, session_id)
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Learning session {session_id} not found",
        )

    # Verify access
    if current_user.role == UserRole.LIBBER.value and session.libber_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied to this session",
        )

    # Get activities
    activities = ActivityService.get_activities_for_session(db, session_id)

    return ActivityListResponse(
        items=[
            {
                "id": a.id,
                "activity_type": getattr(a.activity_type, "value", a.activity_type),
                "blank_type": getattr(a.blank_type, "value", a.blank_type),
                "completion_status": a.completion_status,
                "started_at": a.started_at,
                "completed_at": a.completed_at,
            }
            for a in activities
        ],
        total=len(activities),
    )


@router.post("/sessions/{session_id}/submit", response_model=SubmissionTextResponse)
async def submit_word_text(
    session_id: UUID,
    submission_data: SubmissionTextCreate,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
    submission_service: SubmissionService = Depends(lambda: SubmissionService()),
    moderation_service: ModerationService = Depends(lambda: ModerationService()),
):
    """Submit a word via text input.

    Args:
        session_id: Learning session ID
        submission_data: Submission data (blank_id, word)
        current_user: Current authenticated user
        db: Database session
        submission_service: Submission service
        moderation_service: Moderation service

    Returns:
        Created word submission

    Raises:
        HTTPException: If validation fails or session not found
    """
    # Verify user is a Libber
    if current_user.role != UserRole.LIBBER.value:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Libbers can submit words",
        )

    # Verify session exists and belongs to user
    session = SessionService.get_session(db, session_id)
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Learning session {session_id} not found",
        )

    if session.libber_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied to this session",
        )

    # Submit word
    try:
        submission = await submission_service.submit_word_via_text(
            db=db,
            blank_id=submission_data.blank_id,
            session_id=session_id,
            libber_id=current_user.id,
            word=submission_data.word,
        )

        # Auto-moderate the submission
        submission = await moderation_service.moderate_submission(db, submission.id)

        # Trigger video generation for the submission (async background task)
        video_service = VideoService()
        video = video_service.create_video_for_submission(db, submission.id)
        db.commit()

        # Queue background video generation task
        generate_video_for_submission.apply_async(args=[str(video.id)])

        logger.info(
            f"Triggered video generation for submission {submission.id}, video {video.id}"
        )

        return SubmissionTextResponse(
            submission=SubmissionResponse.model_validate(submission),
            message="Word submitted successfully",
        )

    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
        )


@router.post("/sessions/{session_id}/submit/voice", response_model=SubmissionVoiceResponse)
async def submit_word_voice(
    session_id: UUID,
    blank_id: UUID,
    audio: UploadFile = File(...),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
    submission_service: SubmissionService = Depends(lambda: SubmissionService()),
    moderation_service: ModerationService = Depends(lambda: ModerationService()),
):
    """Submit a word via voice input.

    Args:
        session_id: Learning session ID
        blank_id: Blank ID
        audio: Audio file upload
        current_user: Current authenticated user
        db: Database session
        submission_service: Submission service
        moderation_service: Moderation service

    Returns:
        Created word submission with transcription

    Raises:
        HTTPException: If validation fails or transcription fails
    """
    # Verify user is a Libber
    if current_user.role != UserRole.LIBBER.value:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Libbers can submit words",
        )

    # Verify session exists and belongs to user
    session = SessionService.get_session(db, session_id)
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Learning session {session_id} not found",
        )

    if session.libber_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied to this session",
        )

    # Read audio data
    audio_data = await audio.read()

    # Submit word via voice
    try:
        submission, transcript = await submission_service.submit_word_via_voice(
            db=db,
            blank_id=blank_id,
            session_id=session_id,
            libber_id=current_user.id,
            audio_data=audio_data,
        )

        # Auto-moderate the submission
        submission = await moderation_service.moderate_submission(db, submission.id)

        # Trigger video generation for the submission (async background task)
        video_service = VideoService()
        video = video_service.create_video_for_submission(db, submission.id)
        db.commit()

        # Queue background video generation task
        generate_video_for_submission.apply_async(args=[str(video.id)])

        logger.info(
            f"Triggered video generation for submission {submission.id}, video {video.id}"
        )

        return SubmissionVoiceResponse(
            submission=SubmissionResponse.model_validate(submission),
            transcription=transcript,
            confidence=submission.transcription_confidence or 0.0,
            message="Voice submission transcribed and submitted successfully",
        )

    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to process voice submission: {str(e)}",
        )


@router.post("/sessions/{session_id}/complete", response_model=SessionCompleteResponse)
async def complete_session(
    session_id: UUID,
    complete_request: SessionCompleteRequest,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Complete a learning session and calculate performance score.

    Args:
        session_id: Learning session ID
        complete_request: Completion request (with optional force flag)
        current_user: Current authenticated user
        db: Database session

    Returns:
        Completed session with performance score and feedback

    Raises:
        HTTPException: If session not ready or not found
    """
    # Verify user is a Libber
    if current_user.role != UserRole.LIBBER.value:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Libbers can complete sessions",
        )

    # Verify session exists and belongs to user
    session = SessionService.get_session(db, session_id)
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Learning session {session_id} not found",
        )

    if session.libber_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied to this session",
        )

    # Check if session is ready for completion
    if not complete_request.force:
        is_ready, reason = SessionCompletionService.is_session_ready_for_completion(
            db, session_id
        )
        if not is_ready:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Session not ready for completion: {reason}",
            )

    # Complete session
    try:
        completed_session = SessionCompletionService.complete_session(db, session_id)

        # Generate feedback message based on score
        score = completed_session.performance_score or 0
        if score >= 90:
            feedback = "Outstanding work! You've mastered these concepts!"
        elif score >= 75:
            feedback = "Great job! You're learning well!"
        elif score >= 60:
            feedback = "Good effort! Keep practicing!"
        else:
            feedback = "Nice try! Let's review these concepts again."

        return SessionCompleteResponse(
            session=SessionResponse.model_validate(completed_session),
            performance_score=score,
            feedback_message=feedback,
        )

    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
        )


@router.get("/libbers/{libber_id}/activities")
async def get_libber_activities(
    libber_id: UUID,
    limit: int = 50,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Get learning activities for a Libber (analytics).

    Returns activity history for performance tracking.

    Args:
        libber_id: Libber user ID
        limit: Maximum activities to return
        current_user: Current authenticated user
        db: Database session

    Returns:
        List of learning activities with performance data

    Raises:
        HTTPException: If access denied
    """
    # Verify access - must be the Libber themselves or Uncle Mat
    if current_user.role == UserRole.LIBBER.value and current_user.id != libber_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied to this Libber's activities",
        )

    # Get all sessions for this Libber
    from ...models import LearningSession, LearningActivity

    sessions = (
        db.query(LearningSession)
        .filter(LearningSession.libber_id == libber_id)
        .all()
    )

    session_ids = [s.id for s in sessions]

    # Get activities
    activities = (
        db.query(LearningActivity)
        .filter(LearningActivity.session_id.in_(session_ids))
        .order_by(LearningActivity.created_at.desc())
        .limit(limit)
        .all()
    )

    return {
        "items": [
            {
                "id": str(a.id),
                "session_id": str(a.session_id),
                "activity_type": a.activity_type.value,
                "blank_type": a.blank_type.value,
                "completion_status": a.completion_status,
                "performance_data": a.performance_data,
                "started_at": a.started_at.isoformat(),
                "completed_at": a.completed_at.isoformat() if a.completed_at else None,
            }
            for a in activities
        ],
        "total": len(activities),
    }


@router.get("/sessions/{session_id}/performance")
async def get_session_performance(
    session_id: UUID,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Get performance metrics for a session.

    Returns accuracy, time, and completion rates.

    Args:
        session_id: Learning session ID
        current_user: Current authenticated user
        db: Database session

    Returns:
        Performance metrics dictionary

    Raises:
        HTTPException: If session not found or access denied
    """
    # Get session
    session = SessionService.get_session(db, session_id)
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Learning session {session_id} not found",
        )

    # Verify access
    if current_user.role == UserRole.LIBBER.value and session.libber_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied to this session",
        )

    # Get activities and submissions
    from ...models import LearningActivity, WordSubmission

    activities = (
        db.query(LearningActivity)
        .filter(LearningActivity.session_id == session_id)
        .all()
    )

    submissions = (
        db.query(WordSubmission)
        .filter(WordSubmission.session_id == session_id)
        .all()
    )

    # Calculate metrics
    total_activities = len(activities)
    completed_activities = sum(1 for a in activities if a.completion_status == "completed")

    total_questions = 0
    correct_answers = 0
    total_time = 0

    for activity in activities:
        if activity.performance_data:
            total_questions += activity.performance_data.get("total_questions", 0)
            correct_answers += activity.performance_data.get("correct_answers", 0)
            total_time += activity.performance_data.get("time_seconds", 0)

    accuracy = (correct_answers / total_questions * 100) if total_questions > 0 else 0

    total_submissions = len(submissions)
    approved_submissions = sum(
        1
        for s in submissions
        if s.moderation_status.value == "approved"
    )

    submission_rate = (
        (approved_submissions / total_submissions * 100) if total_submissions > 0 else 0
    )

    return {
        "session_id": str(session_id),
        "performance_score": session.performance_score,
        "activities": {
            "total": total_activities,
            "completed": completed_activities,
            "completion_rate": (
                (completed_activities / total_activities * 100)
                if total_activities > 0
                else 0
            ),
        },
        "quiz_performance": {
            "total_questions": total_questions,
            "correct_answers": correct_answers,
            "accuracy": round(accuracy, 2),
        },
        "submissions": {
            "total": total_submissions,
            "approved": approved_submissions,
            "approval_rate": round(submission_rate, 2),
        },
        "time": {
            "total_seconds": total_time,
            "average_per_activity": (
                round(total_time / completed_activities, 2)
                if completed_activities > 0
                else 0
            ),
        },
    }
