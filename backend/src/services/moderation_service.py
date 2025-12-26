"""
Content Moderation Service
Moderates user-submitted words for appropriateness using AI.
"""
import logging
from typing import List, Optional, Tuple
from uuid import UUID

from sqlalchemy.orm import Session

from ..models import WordSubmission
from ..models.enums import ModerationStatus
from ..integrations.claude_client import ClaudeClient

logger = logging.getLogger(__name__)


class ModerationService:
    """Service for moderating user-submitted content."""

    def __init__(self, claude_client: Optional[ClaudeClient] = None):
        """
        Initialize moderation service.

        Args:
            claude_client: Claude API client (creates new if not provided)
        """
        self.claude_client = claude_client or ClaudeClient()

    async def moderate_word(
        self,
        word: str,
        context: Optional[str] = None,
    ) -> Tuple[bool, List[str]]:
        """
        Moderate a single word for appropriateness.

        Uses AI to detect:
        - Inappropriate language
        - Offensive content
        - Violence references
        - Adult themes

        Args:
            word: The word to moderate
            context: Optional context for the word

        Returns:
            Tuple of (is_appropriate, flags)
            - is_appropriate: True if word is safe for children
            - flags: List of issues found (empty if appropriate)
        """
        # Basic blacklist check (fast filter)
        basic_flags = self._check_basic_blacklist(word)
        if basic_flags:
            logger.warning(f"Word '{word}' failed basic moderation: {basic_flags}")
            return (False, basic_flags)

        # AI-powered moderation for nuanced content
        try:
            ai_appropriate, ai_flags = await self._ai_moderate(word, context)
            if not ai_appropriate:
                logger.warning(f"Word '{word}' flagged by AI: {ai_flags}")
                return (False, ai_flags)
        except Exception as e:
            # If AI moderation fails, be conservative and flag for review
            logger.error(f"AI moderation failed for '{word}': {e}")
            return (False, ["moderation_error"])

        # Passed all checks
        logger.info(f"Word '{word}' passed moderation")
        return (True, [])

    async def moderate_submission(
        self,
        db: Session,
        submission_id: UUID,
    ) -> WordSubmission:
        """
        Moderate a word submission and update its status.

        Args:
            db: Database session
            submission_id: Word submission ID

        Returns:
            Updated WordSubmission

        Raises:
            ValueError: If submission not found
        """
        submission = (
            db.query(WordSubmission)
            .filter(WordSubmission.id == submission_id)
            .first()
        )
        if not submission:
            raise ValueError(f"Word submission {submission_id} not found")

        # Get context from blank
        from ..models import Blank

        blank = db.query(Blank).filter(Blank.id == submission.blank_id).first()
        context = None
        if blank:
            context = f"{blank.context_before} {blank.context_after}"

        # Moderate the word
        is_appropriate, flags = await self.moderate_word(submission.word, context)

        # Update submission status
        if is_appropriate:
            submission.approve()
        else:
            submission.flag(flags)

        db.commit()
        db.refresh(submission)

        logger.info(
            f"Moderated submission {submission_id}: "
            f"status={submission.moderation_status}, flags={flags}"
        )

        return submission

    async def batch_moderate_submissions(
        self,
        db: Session,
        submission_ids: List[UUID],
    ) -> List[WordSubmission]:
        """
        Moderate multiple submissions in batch.

        Args:
            db: Database session
            submission_ids: List of submission IDs to moderate

        Returns:
            List of updated WordSubmission objects
        """
        moderated = []

        for submission_id in submission_ids:
            try:
                submission = await self.moderate_submission(db, submission_id)
                moderated.append(submission)
            except Exception as e:
                logger.error(
                    f"Failed to moderate submission {submission_id}: {e}"
                )
                continue

        logger.info(
            f"Batch moderated {len(moderated)}/{len(submission_ids)} submissions"
        )

        return moderated

    def _check_basic_blacklist(self, word: str) -> List[str]:
        """
        Check word against basic blacklist.

        This is a fast first-pass filter for obviously inappropriate words.

        Args:
            word: The word to check

        Returns:
            List of flags if word is on blacklist, empty list otherwise
        """
        # Normalize word for checking
        word_lower = word.lower().strip()

        # Basic inappropriate words blacklist (minimal set - AI handles nuance)
        # In production, this would be a more comprehensive list
        blacklist = {
            "damn",
            "hell",
            "crap",
            "stupid",
            "idiot",
            "dumb",
            "hate",
            "kill",
            "die",
            "dead",
            "blood",
            "gun",
            "weapon",
        }

        if word_lower in blacklist:
            return ["inappropriate_language"]

        return []

    async def _ai_moderate(
        self,
        word: str,
        context: Optional[str] = None,
    ) -> Tuple[bool, List[str]]:
        """
        Use AI to moderate word for nuanced content.

        Args:
            word: The word to moderate
            context: Optional context

        Returns:
            Tuple of (is_appropriate, flags)
        """
        system_prompt = """You are a content moderation system for a children's educational app (ages 5-10).

Your task is to determine if a word is appropriate for children. Flag words that are:
- Violent or aggressive
- Scary or frightening
- Sexually suggestive
- Related to drugs, alcohol, or tobacco
- Disrespectful or mean-spirited
- Religious or politically divisive

Approve words that are:
- Educational and age-appropriate
- Playful and silly (even if nonsensical)
- Related to nature, animals, objects, activities
- Emotional words (happy, sad, excited) if not extreme

Respond with JSON: {"appropriate": true/false, "flags": ["flag1", "flag2"]}
If appropriate, flags should be empty array."""

        context_text = f" Context: '{context}'" if context else ""
        user_prompt = f"Is this word appropriate for children aged 5-10: '{word}'{context_text}"

        try:
            response = await self.claude_client.generate_text(
                prompt=user_prompt,
                system_prompt=system_prompt,
                max_tokens=150,
            )

            # Parse JSON response
            import json

            # Clean response - remove markdown code blocks if present
            response_text = response.strip()
            if response_text.startswith("```"):
                # Extract JSON from code block
                lines = response_text.split("\n")
                response_text = "\n".join(lines[1:-1])

            result = json.loads(response_text)

            is_appropriate = result.get("appropriate", False)
            flags = result.get("flags", [])

            return (is_appropriate, flags)

        except json.JSONDecodeError as e:
            logger.error(f"Failed to parse AI moderation response: {e}")
            # Be conservative - flag for manual review
            return (False, ["parse_error"])
        except Exception as e:
            logger.error(f"AI moderation request failed: {e}")
            raise

    @staticmethod
    def get_pending_submissions(
        db: Session,
        limit: int = 100,
    ) -> List[WordSubmission]:
        """
        Get pending word submissions that need moderation.

        Args:
            db: Database session
            limit: Maximum number of submissions to return

        Returns:
            List of WordSubmission objects with PENDING status
        """
        return (
            db.query(WordSubmission)
            .filter(WordSubmission.moderation_status == ModerationStatus.PENDING)
            .order_by(WordSubmission.submitted_at)
            .limit(limit)
            .all()
        )

    @staticmethod
    def get_flagged_submissions(
        db: Session,
        limit: int = 100,
    ) -> List[WordSubmission]:
        """
        Get flagged submissions that need Uncle Mat review.

        Args:
            db: Database session
            limit: Maximum number of submissions to return

        Returns:
            List of WordSubmission objects with FLAGGED status
        """
        return (
            db.query(WordSubmission)
            .filter(WordSubmission.moderation_status == ModerationStatus.FLAGGED)
            .order_by(WordSubmission.submitted_at)
            .limit(limit)
            .all()
        )

    @staticmethod
    def approve_submission(
        db: Session,
        submission_id: UUID,
    ) -> WordSubmission:
        """
        Manually approve a flagged submission (Uncle Mat review).

        Args:
            db: Database session
            submission_id: Submission ID

        Returns:
            Updated WordSubmission

        Raises:
            ValueError: If submission not found or not flagged
        """
        submission = (
            db.query(WordSubmission)
            .filter(WordSubmission.id == submission_id)
            .first()
        )
        if not submission:
            raise ValueError(f"Word submission {submission_id} not found")

        submission.approve()
        db.commit()
        db.refresh(submission)

        logger.info(f"Manually approved submission {submission_id}")

        return submission

    @staticmethod
    def reject_submission(
        db: Session,
        submission_id: UUID,
        flags: List[str],
    ) -> WordSubmission:
        """
        Manually reject a submission (Uncle Mat review).

        Args:
            db: Database session
            submission_id: Submission ID
            flags: List of rejection reasons

        Returns:
            Updated WordSubmission

        Raises:
            ValueError: If submission not found
        """
        submission = (
            db.query(WordSubmission)
            .filter(WordSubmission.id == submission_id)
            .first()
        )
        if not submission:
            raise ValueError(f"Word submission {submission_id} not found")

        submission.reject(flags)
        db.commit()
        db.refresh(submission)

        logger.info(
            f"Manually rejected submission {submission_id} with flags: {flags}"
        )

        return submission
