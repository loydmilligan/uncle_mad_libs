"""Submission review service for Uncle Mats."""
import logging
from typing import List, Dict, Any
from uuid import UUID

from sqlalchemy import and_, func
from sqlalchemy.orm import Session, joinedload

from ..models import (
    WordSubmission,
    Blank,
    MadLib,
    User,
    LearningSession,
    Video,
)
from ..models.enums import ModerationStatus, VideoGenerationStatus

logger = logging.getLogger(__name__)


class ReviewService:
    """Service for Uncle Mats to review Libber word submissions."""

    @staticmethod
    def get_madlib_submissions(
        db: Session,
        madlib_id: UUID,
        uncle_mat_id: UUID,
    ) -> List[Dict[str, Any]]:
        """
        Get all word submissions for a mad lib, grouped by blank.

        Args:
            db: Database session
            madlib_id: Mad lib ID
            uncle_mat_id: Uncle Mat ID (for authorization check)

        Returns:
            List of blank dictionaries with their submissions

        Raises:
            ValueError: If mad lib not found or unauthorized
        """
        # Verify mad lib exists and belongs to this Uncle Mat
        madlib = db.query(MadLib).filter(MadLib.id == madlib_id).first()
        if not madlib:
            raise ValueError(f"Mad lib {madlib_id} not found")

        # Get story to check creator
        if madlib.story.created_by != uncle_mat_id:
            raise ValueError("Unauthorized to review this mad lib")

        # Get all blanks for this mad lib with submissions
        blanks = (
            db.query(Blank)
            .filter(Blank.madlib_id == madlib_id)
            .options(
                joinedload(Blank.word_submissions)
                .joinedload(WordSubmission.libber),
                joinedload(Blank.word_submissions)
                .joinedload(WordSubmission.videos),
            )
            .order_by(Blank.position)
            .all()
        )

        result = []
        for blank in blanks:
            # Get approved submissions for this blank
            submissions = [
                {
                    "id": str(sub.id),
                    "word": sub.word,
                    "libber_id": str(sub.libber_id),
                    "libber_name": sub.libber.display_name,
                    "input_method": sub.input_method.value,
                    "submitted_at": sub.submitted_at.isoformat() if sub.submitted_at else None,
                    "is_final_selection": sub.is_final_selection,
                    "moderation_status": sub.moderation_status.value,
                    "videos": [
                        {
                            "id": str(video.id),
                            "status": video.status.value,
                            "cdn_url": video.cdn_url,
                        }
                        for video in sub.videos
                    ],
                }
                for sub in blank.word_submissions
                if sub.moderation_status == ModerationStatus.APPROVED
            ]

            result.append({
                "blank_id": str(blank.id),
                "position": blank.position,
                "blank_type": blank.blank_type.value,
                "context": blank.context,
                "reference_word": blank.reference_word,
                "submissions": submissions,
                "submission_count": len(submissions),
                "has_final_selection": any(s["is_final_selection"] for s in submissions),
            })

        return result

    @staticmethod
    def get_blank_submissions(
        db: Session,
        blank_id: UUID,
        uncle_mat_id: UUID,
    ) -> Dict[str, Any]:
        """
        Get all submissions for a specific blank with detailed information.

        Args:
            db: Database session
            blank_id: Blank ID
            uncle_mat_id: Uncle Mat ID (for authorization check)

        Returns:
            Blank dictionary with submissions and metadata

        Raises:
            ValueError: If blank not found or unauthorized
        """
        # Get blank with submissions
        blank = (
            db.query(Blank)
            .filter(Blank.id == blank_id)
            .options(
                joinedload(Blank.word_submissions)
                .joinedload(WordSubmission.libber),
                joinedload(Blank.word_submissions)
                .joinedload(WordSubmission.videos),
                joinedload(Blank.word_submissions)
                .joinedload(WordSubmission.session),
                joinedload(Blank.madlib),
            )
            .first()
        )

        if not blank:
            raise ValueError(f"Blank {blank_id} not found")

        # Check authorization
        if blank.madlib.story.created_by != uncle_mat_id:
            raise ValueError("Unauthorized to review this blank")

        # Build submissions list with full details
        submissions = []
        for sub in blank.word_submissions:
            if sub.moderation_status == ModerationStatus.APPROVED:
                # Get video status
                video_data = None
                if sub.videos:
                    latest_video = sub.videos[0]  # Latest video
                    video_data = {
                        "id": str(latest_video.id),
                        "status": latest_video.status.value,
                        "cdn_url": latest_video.cdn_url,
                        "duration_seconds": latest_video.duration_seconds,
                        "progress": latest_video.progress if latest_video.status == VideoGenerationStatus.PROCESSING else None,
                    }

                submissions.append({
                    "id": str(sub.id),
                    "word": sub.word,
                    "libber": {
                        "id": str(sub.libber_id),
                        "display_name": sub.libber.display_name,
                        "age": sub.libber.age,
                    },
                    "session": {
                        "id": str(sub.session_id),
                        "completed_at": sub.session.completed_at.isoformat() if sub.session.completed_at else None,
                        "performance_score": sub.session.performance_score,
                    },
                    "input_method": sub.input_method.value,
                    "transcription_confidence": sub.transcription_confidence,
                    "submitted_at": sub.submitted_at.isoformat() if sub.submitted_at else None,
                    "is_final_selection": sub.is_final_selection,
                    "video": video_data,
                })

        return {
            "blank": {
                "id": str(blank.id),
                "position": blank.position,
                "blank_type": blank.blank_type.value,
                "context": blank.context,
                "reference_word": blank.reference_word,
                "educational_note": blank.educational_note,
            },
            "madlib": {
                "id": str(blank.madlib_id),
                "title": blank.madlib.title,
            },
            "submissions": submissions,
            "total_submissions": len(submissions),
            "has_final_selection": any(s["is_final_selection"] for s in submissions),
        }

    @staticmethod
    def get_submission_statistics(
        db: Session,
        madlib_id: UUID,
    ) -> Dict[str, Any]:
        """
        Get submission statistics for a mad lib.

        Args:
            db: Database session
            madlib_id: Mad lib ID

        Returns:
            Statistics dictionary
        """
        # Count total blanks
        total_blanks = db.query(Blank).filter(Blank.madlib_id == madlib_id).count()

        # Count blanks with submissions
        blanks_with_submissions = (
            db.query(Blank.id)
            .join(WordSubmission)
            .filter(
                Blank.madlib_id == madlib_id,
                WordSubmission.moderation_status == ModerationStatus.APPROVED,
            )
            .distinct()
            .count()
        )

        # Count blanks with final selections
        blanks_with_selections = (
            db.query(Blank.id)
            .join(WordSubmission)
            .filter(
                Blank.madlib_id == madlib_id,
                WordSubmission.is_final_selection == True,
            )
            .distinct()
            .count()
        )

        # Count total approved submissions
        total_submissions = (
            db.query(WordSubmission)
            .join(Blank)
            .filter(
                Blank.madlib_id == madlib_id,
                WordSubmission.moderation_status == ModerationStatus.APPROVED,
            )
            .count()
        )

        # Count unique Libbers
        unique_libbers = (
            db.query(WordSubmission.libber_id)
            .join(Blank)
            .filter(
                Blank.madlib_id == madlib_id,
                WordSubmission.moderation_status == ModerationStatus.APPROVED,
            )
            .distinct()
            .count()
        )

        return {
            "total_blanks": total_blanks,
            "blanks_with_submissions": blanks_with_submissions,
            "blanks_with_selections": blanks_with_selections,
            "total_submissions": total_submissions,
            "unique_libbers": unique_libbers,
            "completion_percentage": (blanks_with_selections / total_blanks * 100) if total_blanks > 0 else 0,
        }
