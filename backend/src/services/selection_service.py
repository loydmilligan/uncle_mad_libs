"""Final word selection service for Uncle Mats."""
import logging
from datetime import datetime
from typing import Optional
from uuid import UUID

from sqlalchemy.orm import Session

from ..models import WordSubmission, Blank, MadLib
from ..models.enums import BlankStatus, ModerationStatus

logger = logging.getLogger(__name__)


class SelectionService:
    """Service for selecting final words for blanks."""

    @staticmethod
    def select_final_word(
        db: Session,
        blank_id: UUID,
        submission_id: UUID,
        uncle_mat_id: UUID,
    ) -> WordSubmission:
        """
        Select a submission as the final word for a blank.

        Only one submission per blank can be marked as final. This method:
        1. Verifies authorization
        2. Clears any existing final selection
        3. Marks the specified submission as final
        4. Updates blank status

        Args:
            db: Database session
            blank_id: Blank ID
            submission_id: Submission ID to select as final
            uncle_mat_id: Uncle Mat ID (for authorization)

        Returns:
            Selected submission

        Raises:
            ValueError: If submission not found, not approved, or unauthorized
        """
        # Get blank and verify authorization
        blank = db.query(Blank).filter(Blank.id == blank_id).first()
        if not blank:
            raise ValueError(f"Blank {blank_id} not found")

        # Check authorization via mad lib -> story -> creator
        madlib = db.query(MadLib).filter(MadLib.id == blank.madlib_id).first()
        if not madlib or madlib.story.created_by != uncle_mat_id:
            raise ValueError("Unauthorized to select final word for this blank")

        # Get submission and verify it belongs to this blank
        submission = (
            db.query(WordSubmission)
            .filter(
                WordSubmission.id == submission_id,
                WordSubmission.blank_id == blank_id,
            )
            .first()
        )

        if not submission:
            raise ValueError(
                f"Submission {submission_id} not found for blank {blank_id}"
            )

        # Verify submission is approved
        if submission.moderation_status != ModerationStatus.APPROVED:
            raise ValueError(
                f"Cannot select submission with status {submission.moderation_status.value}"
            )

        # Clear existing final selections for this blank
        db.query(WordSubmission).filter(
            WordSubmission.blank_id == blank_id,
            WordSubmission.is_final_selection == True,
        ).update(
            {
                "is_final_selection": False,
            },
            synchronize_session=False,
        )

        # Mark this submission as final
        submission.is_final_selection = True
        submission.reviewed_at = datetime.utcnow()

        # Update blank status to finalized
        blank.status = BlankStatus.FINALIZED

        db.commit()
        db.refresh(submission)

        logger.info(
            f"Selected final word '{submission.word}' for blank {blank_id} "
            f"by Uncle Mat {uncle_mat_id}"
        )

        return submission

    @staticmethod
    def clear_final_selection(
        db: Session,
        blank_id: UUID,
        uncle_mat_id: UUID,
    ) -> None:
        """
        Clear the final selection for a blank.

        Args:
            db: Database session
            blank_id: Blank ID
            uncle_mat_id: Uncle Mat ID (for authorization)

        Raises:
            ValueError: If blank not found or unauthorized
        """
        # Get blank and verify authorization
        blank = db.query(Blank).filter(Blank.id == blank_id).first()
        if not blank:
            raise ValueError(f"Blank {blank_id} not found")

        madlib = db.query(MadLib).filter(MadLib.id == blank.madlib_id).first()
        if not madlib or madlib.story.created_by != uncle_mat_id:
            raise ValueError("Unauthorized to modify selections for this blank")

        # Clear all final selections
        db.query(WordSubmission).filter(
            WordSubmission.blank_id == blank_id,
            WordSubmission.is_final_selection == True,
        ).update(
            {"is_final_selection": False},
            synchronize_session=False,
        )

        # Update blank status back to submitted
        blank.status = BlankStatus.SUBMITTED

        db.commit()

        logger.info(f"Cleared final selection for blank {blank_id}")

    @staticmethod
    def get_final_word(
        db: Session,
        blank_id: UUID,
    ) -> Optional[WordSubmission]:
        """
        Get the final selected word for a blank.

        Args:
            db: Database session
            blank_id: Blank ID

        Returns:
            Final submission if selected, None otherwise
        """
        return (
            db.query(WordSubmission)
            .filter(
                WordSubmission.blank_id == blank_id,
                WordSubmission.is_final_selection == True,
            )
            .first()
        )

    @staticmethod
    def is_madlib_complete(
        db: Session,
        madlib_id: UUID,
    ) -> bool:
        """
        Check if all blanks in a mad lib have final selections.

        Args:
            db: Database session
            madlib_id: Mad lib ID

        Returns:
            True if all blanks have final words selected
        """
        # Count total blanks
        total_blanks = (
            db.query(Blank)
            .filter(Blank.madlib_id == madlib_id)
            .count()
        )

        if total_blanks == 0:
            return False

        # Count blanks with final selections
        selected_blanks = (
            db.query(Blank.id)
            .join(WordSubmission)
            .filter(
                Blank.madlib_id == madlib_id,
                WordSubmission.is_final_selection == True,
            )
            .distinct()
            .count()
        )

        return selected_blanks == total_blanks
