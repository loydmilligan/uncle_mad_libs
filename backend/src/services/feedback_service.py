"""Feedback message service for Uncle Mat to Libber communication."""
import logging
from datetime import datetime
from typing import List, Optional
from uuid import UUID

from sqlalchemy.orm import Session, joinedload
from sqlalchemy import and_, or_

from ..models import FeedbackMessage, WordSubmission, User
from ..models.enums import EncouragementType, UserRole

logger = logging.getLogger(__name__)


class FeedbackService:
    """Service for managing feedback messages between Uncle Mats and Libbers."""

    @staticmethod
    def send_feedback(
        db: Session,
        submission_id: UUID,
        uncle_mat_id: UUID,
        encouragement_type: EncouragementType,
        message: str,
    ) -> FeedbackMessage:
        """
        Send feedback from Uncle Mat to Libber about a submission.

        Args:
            db: Database session
            submission_id: Word submission ID
            uncle_mat_id: Uncle Mat user ID
            encouragement_type: Type of feedback
            message: Feedback message text

        Returns:
            Created feedback message

        Raises:
            ValueError: If submission not found or invalid
        """
        # Verify submission exists and get Libber ID
        submission = (
            db.query(WordSubmission)
            .filter(WordSubmission.id == submission_id)
            .first()
        )

        if not submission:
            raise ValueError(f"Submission {submission_id} not found")

        # Verify Uncle Mat has permission
        # (Could add more sophisticated authorization here)
        uncle_mat = db.query(User).filter(User.id == uncle_mat_id).first()
        if not uncle_mat or uncle_mat.role != UserRole.UNCLE_MAT.value:
            raise ValueError("Only Uncle Mats can send feedback")

        # Validate message
        if not message or len(message.strip()) == 0:
            raise ValueError("Feedback message cannot be empty")

        if len(message) > 1000:
            raise ValueError("Feedback message too long (max 1000 characters)")

        # Create feedback message
        feedback = FeedbackMessage(
            uncle_mat_id=uncle_mat_id,
            libber_id=submission.libber_id,
            submission_id=submission_id,
            encouragement_type=encouragement_type,
            message=message.strip(),
            is_read=False,
        )

        db.add(feedback)
        db.commit()
        db.refresh(feedback)

        logger.info(
            f"Uncle Mat {uncle_mat_id} sent {encouragement_type.value} feedback "
            f"to Libber {submission.libber_id} for submission {submission_id}"
        )

        # TODO: Send push notification to Libber (Phase 10)
        # NotificationService.notify_feedback_received(
        #     libber_id=submission.libber_id,
        #     feedback_id=feedback.id
        # )

        return feedback

    @staticmethod
    def get_libber_feedback(
        db: Session,
        libber_id: UUID,
        unread_only: bool = False,
        limit: int = 50,
        offset: int = 0,
    ) -> List[FeedbackMessage]:
        """
        Get all feedback messages for a Libber.

        Args:
            db: Database session
            libber_id: Libber user ID
            unread_only: Only return unread messages
            limit: Maximum number of messages to return
            offset: Pagination offset

        Returns:
            List of feedback messages
        """
        query = (
            db.query(FeedbackMessage)
            .filter(FeedbackMessage.libber_id == libber_id)
            .options(
                joinedload(FeedbackMessage.uncle_mat),
                joinedload(FeedbackMessage.submission),
            )
        )

        if unread_only:
            query = query.filter(FeedbackMessage.is_read == False)

        feedback_list = (
            query
            .order_by(FeedbackMessage.created_at.desc())
            .limit(limit)
            .offset(offset)
            .all()
        )

        return feedback_list

    @staticmethod
    def get_feedback_by_submission(
        db: Session,
        submission_id: UUID,
    ) -> List[FeedbackMessage]:
        """
        Get all feedback for a specific submission.

        Args:
            db: Database session
            submission_id: Word submission ID

        Returns:
            List of feedback messages
        """
        return (
            db.query(FeedbackMessage)
            .filter(FeedbackMessage.submission_id == submission_id)
            .options(joinedload(FeedbackMessage.uncle_mat))
            .order_by(FeedbackMessage.created_at.desc())
            .all()
        )

    @staticmethod
    def mark_as_read(
        db: Session,
        feedback_id: UUID,
        libber_id: UUID,
    ) -> FeedbackMessage:
        """
        Mark a feedback message as read by the Libber.

        Args:
            db: Database session
            feedback_id: Feedback message ID
            libber_id: Libber ID (for authorization)

        Returns:
            Updated feedback message

        Raises:
            ValueError: If feedback not found or unauthorized
        """
        feedback = (
            db.query(FeedbackMessage)
            .filter(FeedbackMessage.id == feedback_id)
            .first()
        )

        if not feedback:
            raise ValueError(f"Feedback {feedback_id} not found")

        if feedback.libber_id != libber_id:
            raise ValueError("Unauthorized to mark this feedback as read")

        if not feedback.is_read:
            feedback.mark_as_read()
            db.commit()
            db.refresh(feedback)

        return feedback

    @staticmethod
    def mark_all_as_read(
        db: Session,
        libber_id: UUID,
    ) -> int:
        """
        Mark all unread feedback messages as read for a Libber.

        Args:
            db: Database session
            libber_id: Libber ID

        Returns:
            Number of messages marked as read
        """
        count = (
            db.query(FeedbackMessage)
            .filter(
                FeedbackMessage.libber_id == libber_id,
                FeedbackMessage.is_read == False,
            )
            .update(
                {
                    "is_read": True,
                    "read_at": datetime.utcnow(),
                },
                synchronize_session=False,
            )
        )

        db.commit()

        logger.info(f"Marked {count} feedback messages as read for Libber {libber_id}")

        return count

    @staticmethod
    def get_unread_count(
        db: Session,
        libber_id: UUID,
    ) -> int:
        """
        Get count of unread feedback messages for a Libber.

        Args:
            db: Database session
            libber_id: Libber ID

        Returns:
            Number of unread messages
        """
        return (
            db.query(FeedbackMessage)
            .filter(
                FeedbackMessage.libber_id == libber_id,
                FeedbackMessage.is_read == False,
            )
            .count()
        )

    @staticmethod
    def delete_feedback(
        db: Session,
        feedback_id: UUID,
        uncle_mat_id: UUID,
    ) -> None:
        """
        Delete a feedback message (only by the Uncle Mat who sent it).

        Args:
            db: Database session
            feedback_id: Feedback message ID
            uncle_mat_id: Uncle Mat ID (for authorization)

        Raises:
            ValueError: If feedback not found or unauthorized
        """
        feedback = (
            db.query(FeedbackMessage)
            .filter(FeedbackMessage.id == feedback_id)
            .first()
        )

        if not feedback:
            raise ValueError(f"Feedback {feedback_id} not found")

        if feedback.uncle_mat_id != uncle_mat_id:
            raise ValueError("Only the sender can delete feedback")

        db.delete(feedback)
        db.commit()

        logger.info(f"Deleted feedback {feedback_id} by Uncle Mat {uncle_mat_id}")
