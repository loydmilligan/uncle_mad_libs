"""Submission combination service for creative word merging."""
import logging
from datetime import datetime
from typing import List
from uuid import UUID, uuid4

from sqlalchemy.orm import Session

from ..models import WordSubmission, Blank, MadLib, User
from ..models.enums import BlankStatus, ModerationStatus, InputMethod
from ..integrations.claude_client import ClaudeClient

logger = logging.getLogger(__name__)


class CombinationService:
    """Service for combining multiple submissions into a creative final word."""

    def __init__(self):
        """Initialize combination service with Claude client."""
        self.claude_client = ClaudeClient()

    async def combine_submissions(
        self,
        db: Session,
        blank_id: UUID,
        submission_ids: List[UUID],
        uncle_mat_id: UUID,
    ) -> WordSubmission:
        """
        Combine multiple submissions into a single creative word.

        Uses AI to merge multiple Libber submissions into a creative
        combination that preserves aspects of each contribution.

        Examples:
        - "sunny" + "rainy" → "sunshiny-rainy"
        - "dragon" + "unicorn" → "dragonicorn"
        - "happy" + "excited" → "happily-excited"

        Args:
            db: Database session
            blank_id: Blank ID
            submission_ids: List of submission IDs to combine (2-4 submissions)
            uncle_mat_id: Uncle Mat ID (for authorization)

        Returns:
            New combined submission marked as final

        Raises:
            ValueError: If invalid input or unauthorized
        """
        # Validate input
        if len(submission_ids) < 2:
            raise ValueError("Must combine at least 2 submissions")
        if len(submission_ids) > 4:
            raise ValueError("Can combine maximum 4 submissions")

        # Get blank and verify authorization
        blank = db.query(Blank).filter(Blank.id == blank_id).first()
        if not blank:
            raise ValueError(f"Blank {blank_id} not found")

        madlib = db.query(MadLib).filter(MadLib.id == blank.madlib_id).first()
        if not madlib or madlib.story.created_by != uncle_mat_id:
            raise ValueError("Unauthorized to combine submissions for this blank")

        # Get all submissions and verify they belong to this blank
        submissions = (
            db.query(WordSubmission)
            .filter(
                WordSubmission.id.in_(submission_ids),
                WordSubmission.blank_id == blank_id,
                WordSubmission.moderation_status == ModerationStatus.APPROVED,
            )
            .all()
        )

        if len(submissions) != len(submission_ids):
            raise ValueError("One or more submissions not found or not approved")

        # Extract words and Libber info
        words = [sub.word for sub in submissions]
        libber_names = [sub.libber.display_name for sub in submissions]

        # Generate combined word using Claude
        combined_word = await self._generate_combined_word(
            words=words,
            blank_type=blank.blank_type.value,
            context=blank.context,
        )

        logger.info(
            f"Generated combined word '{combined_word}' from {words} "
            f"for blank {blank_id}"
        )

        # Create new submission for the combined word
        # Use the first Libber's ID as the primary contributor
        combined_submission = WordSubmission(
            id=uuid4(),
            blank_id=blank_id,
            session_id=submissions[0].session_id,
            libber_id=submissions[0].libber_id,
            word=combined_word,
            input_method=InputMethod.TEXT,
            moderation_status=ModerationStatus.APPROVED,  # Pre-approved
            moderation_flags=[],
            is_final_selection=True,
            submitted_at=datetime.utcnow(),
            reviewed_at=datetime.utcnow(),
        )

        # Store metadata about the combination
        # Note: This could be stored in a new field on WordSubmission
        # or in a separate CombinedSubmission table in future iterations
        logger.info(
            f"Combined submission created from: {libber_names} "
            f"with words: {words}"
        )

        # Clear existing final selections
        db.query(WordSubmission).filter(
            WordSubmission.blank_id == blank_id,
            WordSubmission.is_final_selection == True,
        ).update(
            {"is_final_selection": False},
            synchronize_session=False,
        )

        # Add combined submission
        db.add(combined_submission)

        # Update blank status
        blank.status = BlankStatus.FINALIZED

        db.commit()
        db.refresh(combined_submission)

        return combined_submission

    async def _generate_combined_word(
        self,
        words: List[str],
        blank_type: str,
        context: str,
    ) -> str:
        """
        Use Claude AI to generate a creative combination of words.

        Args:
            words: List of words to combine
            blank_type: Type of blank (noun, adjective, etc.)
            context: Context from the story

        Returns:
            Combined word
        """
        prompt = f"""You are helping combine multiple children's word submissions into a single creative word for a Mad Libs story.

Task: Combine these {blank_type} submissions into ONE creative word:
Words to combine: {', '.join(words)}

Story context: "{context}"

Guidelines:
- Create a FUN, PLAYFUL combination that kids will love
- Keep it age-appropriate for 5-10 year olds
- Preserve elements from EACH word when possible
- Make it pronounceable and memorable
- Use hyphens for clarity (e.g., "happy-silly")
- OR blend words creatively (e.g., "dragon" + "unicorn" = "dragonicorn")
- Maximum 30 characters

Examples:
- "sunny" + "rainy" = "sunny-rainy" or "sunrainy"
- "dragon" + "unicorn" = "dragonicorn"
- "happy" + "excited" + "joyful" = "happily-joyful"

Return ONLY the combined word, nothing else."""

        try:
            response = await self.claude_client.generate_text(
                prompt=prompt,
                max_tokens=50,
                temperature=0.8,  # Higher temperature for creativity
            )

            combined_word = response.strip().lower()

            # Validate length
            if len(combined_word) > 30:
                # If too long, just hyphenate the words
                combined_word = "-".join(words[:3])  # Use first 3 words max

            # Clean up
            combined_word = combined_word.replace('"', '').replace("'", '')

            return combined_word

        except Exception as e:
            logger.error(f"Error generating combined word: {e}")
            # Fallback: just hyphenate the words
            return "-".join(words[:3])

    @staticmethod
    def can_combine(
        db: Session,
        blank_id: UUID,
    ) -> bool:
        """
        Check if a blank has enough submissions to combine.

        Args:
            db: Database session
            blank_id: Blank ID

        Returns:
            True if blank has 2+ approved submissions
        """
        count = (
            db.query(WordSubmission)
            .filter(
                WordSubmission.blank_id == blank_id,
                WordSubmission.moderation_status == ModerationStatus.APPROVED,
            )
            .count()
        )

        return count >= 2
