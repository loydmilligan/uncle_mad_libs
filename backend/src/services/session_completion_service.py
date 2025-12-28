"""
Session Completion Service
Handles learning session completion and performance calculation.
"""
import logging
from typing import List, Optional
from uuid import UUID

from sqlalchemy.orm import Session

from ..models import LearningSession, LearningActivity, WordSubmission
from ..models.enums import SessionStatus, ModerationStatus

logger = logging.getLogger(__name__)


class SessionCompletionService:
    """Service for completing learning sessions and calculating performance."""

    @staticmethod
    def calculate_session_performance(
        db: Session,
        session_id: UUID,
    ) -> int:
        """
        Calculate performance score for a learning session.

        Score is based on:
        - Activity completion (40%)
        - Activity performance (40%)
        - Word submissions quality (20%)

        Args:
            db: Database session
            session_id: Learning session ID

        Returns:
            Performance score 0-100

        Raises:
            ValueError: If session not found
        """
        # Get session
        session = (
            db.query(LearningSession)
            .filter(LearningSession.id == session_id)
            .first()
        )
        if not session:
            raise ValueError(f"Learning session {session_id} not found")

        # Get activities
        activities = (
            db.query(LearningActivity)
            .filter(LearningActivity.session_id == session_id)
            .all()
        )

        # Get word submissions
        submissions = (
            db.query(WordSubmission)
            .filter(WordSubmission.session_id == session_id)
            .all()
        )

        # Calculate activity completion score (40 points)
        completion_score = SessionCompletionService._calculate_completion_score(
            activities
        )

        # Calculate activity performance score (40 points)
        performance_score = SessionCompletionService._calculate_activity_performance(
            activities
        )

        # Calculate submission quality score (20 points)
        submission_score = SessionCompletionService._calculate_submission_score(
            submissions
        )

        # Total score
        total_score = completion_score + performance_score + submission_score

        logger.info(
            f"Session {session_id} performance: "
            f"completion={completion_score}, "
            f"performance={performance_score}, "
            f"submissions={submission_score}, "
            f"total={total_score}"
        )

        return int(total_score)

    @staticmethod
    def _calculate_completion_score(activities: List[LearningActivity]) -> float:
        """Calculate score based on activity completion."""
        if not activities:
            return 0.0

        completed_count = sum(
            1 for a in activities if a.completion_status == "completed"
        )
        completion_rate = completed_count / len(activities)

        # 40 points for completion
        return completion_rate * 40.0

    @staticmethod
    def _calculate_activity_performance(
        activities: List[LearningActivity],
    ) -> float:
        """Calculate score based on activity performance data."""
        if not activities:
            return 0.0

        total_performance = 0.0
        activity_count = 0

        for activity in activities:
            if activity.completion_status == "completed":
                perf_data = activity.performance_data or {}

                correct = perf_data.get("correct_answers", 0)
                total = perf_data.get("total_questions", 0)

                if total > 0:
                    activity_performance = (correct / total) * 100
                    total_performance += activity_performance
                    activity_count += 1

        if activity_count == 0:
            return 0.0

        avg_performance = total_performance / activity_count

        # 40 points for performance, scaled to average
        return (avg_performance / 100) * 40.0

    @staticmethod
    def _calculate_submission_score(submissions: List[WordSubmission]) -> float:
        """Calculate score based on word submission quality."""
        if not submissions:
            return 0.0

        approved_count = sum(
            1
            for s in submissions
            if s.moderation_status == ModerationStatus.APPROVED
        )

        # Bonus points for voice input (shows engagement)
        voice_count = sum(
            1 for s in submissions if s.is_voice_input() and s.is_approved()
        )

        submission_rate = approved_count / len(submissions)
        voice_bonus = (voice_count / len(submissions)) * 5  # Up to 5 bonus points

        # 20 points for submissions + bonus
        score = (submission_rate * 15.0) + voice_bonus

        return min(score, 20.0)  # Cap at 20 points

    @staticmethod
    def complete_session(
        db: Session,
        session_id: UUID,
    ) -> LearningSession:
        """
        Mark a session as completed and calculate final score.

        Args:
            db: Database session
            session_id: Learning session ID

        Returns:
            Updated LearningSession

        Raises:
            ValueError: If session not found or not in progress
        """
        session = (
            db.query(LearningSession)
            .filter(LearningSession.id == session_id)
            .first()
        )
        if not session:
            raise ValueError(f"Learning session {session_id} not found")

        # Calculate performance
        performance_score = SessionCompletionService.calculate_session_performance(
            db, session_id
        )

        # Complete session
        session.complete_session(performance_score)

        db.commit()
        db.refresh(session)

        logger.info(
            f"Completed session {session_id} with score {performance_score}"
        )

        return session

    @staticmethod
    def is_session_ready_for_completion(
        db: Session,
        session_id: UUID,
    ) -> tuple[bool, str]:
        """
        Check if a session is ready to be completed.

        A session is ready if:
        - All 3 word submissions are present
        - All submissions are approved
        - All activities are completed

        Args:
            db: Database session
            session_id: Learning session ID

        Returns:
            Tuple of (is_ready, reason)
        """
        session = (
            db.query(LearningSession)
            .filter(LearningSession.id == session_id)
            .first()
        )
        if not session:
            return (False, "Session not found")

        if session.status != SessionStatus.IN_PROGRESS:
            return (False, f"Session status is {session.status}, not IN_PROGRESS")

        # Check word submissions
        submissions = (
            db.query(WordSubmission)
            .filter(WordSubmission.session_id == session_id)
            .all()
        )

        if len(submissions) < 3:
            return (
                False,
                f"Only {len(submissions)} of 3 word submissions completed",
            )

        unapproved = [
            s for s in submissions if s.moderation_status != ModerationStatus.APPROVED
        ]
        if unapproved:
            return (
                False,
                f"{len(unapproved)} submissions pending moderation",
            )

        # Check activities (optional - not required for completion)
        activities = (
            db.query(LearningActivity)
            .filter(LearningActivity.session_id == session_id)
            .all()
        )

        incomplete_activities = [
            a for a in activities if a.completion_status == "pending"
        ]
        if incomplete_activities:
            return (
                False,
                f"{len(incomplete_activities)} activities not completed",
            )

        return (True, "Session ready for completion")

    @staticmethod
    def auto_complete_eligible_sessions(
        db: Session,
        limit: int = 100,
    ) -> List[LearningSession]:
        """
        Automatically complete sessions that are ready.

        Args:
            db: Database session
            limit: Maximum sessions to process

        Returns:
            List of completed LearningSession objects
        """
        # Get in-progress sessions
        sessions = (
            db.query(LearningSession)
            .filter(LearningSession.status == SessionStatus.IN_PROGRESS)
            .limit(limit)
            .all()
        )

        completed_sessions = []

        for session in sessions:
            is_ready, reason = SessionCompletionService.is_session_ready_for_completion(
                db, session.id
            )

            if is_ready:
                try:
                    completed_session = SessionCompletionService.complete_session(
                        db, session.id
                    )
                    completed_sessions.append(completed_session)
                except Exception as e:
                    logger.error(
                        f"Failed to auto-complete session {session.id}: {e}"
                    )
                    continue
            else:
                logger.debug(
                    f"Session {session.id} not ready for completion: {reason}"
                )

        logger.info(
            f"Auto-completed {len(completed_sessions)} of {len(sessions)} sessions"
        )

        return completed_sessions

    @staticmethod
    def get_session_summary(
        db: Session,
        session_id: UUID,
    ) -> dict:
        """
        Get a summary of session progress.

        Args:
            db: Database session
            session_id: Learning session ID

        Returns:
            Dictionary with session summary

        Raises:
            ValueError: If session not found
        """
        session = (
            db.query(LearningSession)
            .filter(LearningSession.id == session_id)
            .first()
        )
        if not session:
            raise ValueError(f"Learning session {session_id} not found")

        # Get activities
        activities = (
            db.query(LearningActivity)
            .filter(LearningActivity.session_id == session_id)
            .all()
        )

        # Get submissions
        submissions = (
            db.query(WordSubmission)
            .filter(WordSubmission.session_id == session_id)
            .all()
        )

        # Calculate progress
        total_activities = len(activities)
        completed_activities = sum(
            1 for a in activities if a.completion_status == "completed"
        )

        total_submissions_needed = 3
        submitted_count = len(submissions)
        approved_count = sum(
            1
            for s in submissions
            if s.moderation_status == ModerationStatus.APPROVED
        )

        is_ready, ready_reason = SessionCompletionService.is_session_ready_for_completion(
            db, session_id
        )

        status_value = getattr(session.status, "value", session.status)

        return {
            "session_id": str(session_id),
            "status": status_value,
            "session_number": session.session_number,
            "activities": {
                "total": total_activities,
                "completed": completed_activities,
                "progress_pct": (
                    (completed_activities / total_activities * 100)
                    if total_activities > 0
                    else 0
                ),
            },
            "submissions": {
                "needed": total_submissions_needed,
                "submitted": submitted_count,
                "approved": approved_count,
                "progress_pct": (submitted_count / total_submissions_needed * 100),
            },
            "ready_for_completion": is_ready,
            "completion_reason": ready_reason,
            "performance_score": session.performance_score,
            "feedback_shown": session.feedback_shown,
        }
