"""
Blank Suggestion Service for creating blanks from AI analysis.

Converts AI-suggested blank positions into Blank model instances with
proper validation and context extraction.
"""
import logging
import re
from typing import Optional
from uuid import UUID

from sqlalchemy.orm import Session

from ..models import Blank, MadLib, Story
from ..models.enums import BlankType, BlankStatus

logger = logging.getLogger(__name__)


class BlankSuggestionService:
    """Service for creating and managing blank suggestions."""

    @staticmethod
    def tokenize_story(story_text: str) -> list[str]:
        """
        Tokenize story text into words.

        Args:
            story_text: The story text to tokenize

        Returns:
            List of words/tokens
        """
        # Simple word tokenization (can be enhanced with NLTK/spaCy)
        words = re.findall(r'\b\w+\b', story_text)
        return words

    @staticmethod
    def get_context(
        words: list[str],
        position: int,
        context_length: int = 50,
    ) -> tuple[str, str]:
        """
        Extract context before and after a word position.

        Args:
            words: List of all words in the story
            position: Position of the blank word
            context_length: Maximum characters for each context

        Returns:
            Tuple of (context_before, context_after)
        """
        # Get words before and after
        before_words = words[max(0, position - 5):position]
        after_words = words[position + 1:min(len(words), position + 6)]

        # Join into strings
        context_before = ' '.join(before_words)
        context_after = ' '.join(after_words)

        # Truncate to max length
        if len(context_before) > context_length:
            context_before = '...' + context_before[-context_length:]

        if len(context_after) > context_length:
            context_after = context_after[:context_length] + '...'

        return (context_before, context_after)

    @staticmethod
    def validate_blank_type(blank_type: str) -> bool:
        """
        Validate that blank type is one of the supported types.

        Args:
            blank_type: The blank type string

        Returns:
            True if valid, False otherwise
        """
        try:
            BlankType(blank_type)
            return True
        except ValueError:
            return False

    @staticmethod
    def validate_relational_blank(
        blank_type: BlankType,
        reference_word: Optional[str],
        reference_position: Optional[int],
        story_words: list[str],
    ) -> tuple[bool, str]:
        """
        Validate relational blank requirements.

        Args:
            blank_type: The type of blank
            reference_word: The reference word (if relational)
            reference_position: Position of reference word (if relational)
            story_words: All words in the story

        Returns:
            Tuple of (is_valid, error_message)
        """
        is_relational = blank_type in (
            BlankType.RHYME,
            BlankType.HOMOPHONE,
            BlankType.SYNONYM,
            BlankType.ANTONYM,
        )

        if is_relational:
            if not reference_word or reference_position is None:
                return (
                    False,
                    f"Relational blank type {blank_type} requires reference_word and reference_position"
                )

            # Verify reference position is valid and word matches
            if reference_position < 0 or reference_position >= len(story_words):
                return (
                    False,
                    f"Reference position {reference_position} is out of range"
                )

            actual_word = story_words[reference_position].lower()
            if actual_word != reference_word.lower():
                return (
                    False,
                    f"Reference word '{reference_word}' does not match word at position {reference_position}: '{actual_word}'"
                )

        else:
            # Non-relational blanks should not have reference fields
            if reference_word or reference_position is not None:
                return (
                    False,
                    f"Non-relational blank type {blank_type} should not have reference_word or reference_position"
                )

        return (True, "")

    @staticmethod
    def create_blank_from_suggestion(
        db: Session,
        madlib_id: UUID,
        suggestion: dict,
        story_text: str,
    ) -> tuple[Optional[Blank], Optional[str]]:
        """
        Create a Blank from an AI suggestion.

        Args:
            db: Database session
            madlib_id: ID of the mad lib
            suggestion: Suggestion dict from AI analysis
            story_text: The story text for context extraction

        Returns:
            Tuple of (created Blank or None, error message or None)
        """
        try:
            # Extract fields from suggestion
            position = suggestion.get('position')
            original_word = suggestion.get('original_word')
            blank_type_str = suggestion.get('blank_type')
            hint = suggestion.get('hint')
            reference_word = suggestion.get('reference_word')
            reference_position = suggestion.get('reference_position')

            # Validate required fields
            if position is None or not original_word or not blank_type_str:
                return (None, "Missing required fields: position, original_word, or blank_type")

            # Validate blank type
            if not BlankSuggestionService.validate_blank_type(blank_type_str):
                return (None, f"Invalid blank type: {blank_type_str}")

            blank_type = BlankType(blank_type_str)

            # Tokenize story
            words = BlankSuggestionService.tokenize_story(story_text)

            # Validate position
            if position < 0 or position >= len(words):
                return (None, f"Position {position} is out of range")

            # Validate word at position
            actual_word = words[position]
            if actual_word.lower() != original_word.lower():
                logger.warning(
                    f"Word mismatch at position {position}: "
                    f"expected '{original_word}', found '{actual_word}'"
                )
                # Use actual word from story
                original_word = actual_word

            # Validate relational blank
            is_valid, error_msg = BlankSuggestionService.validate_relational_blank(
                blank_type, reference_word, reference_position, words
            )
            if not is_valid:
                return (None, error_msg)

            # Get context
            context_before, context_after = BlankSuggestionService.get_context(
                words, position
            )

            # Use provided context if available (from AI)
            if 'context_before' in suggestion:
                context_before = suggestion['context_before'][:50]
            if 'context_after' in suggestion:
                context_after = suggestion['context_after'][:50]

            # Create blank
            blank = Blank(
                mad_lib_id=madlib_id,
                position_in_story=position,
                context_before=context_before,
                context_after=context_after,
                blank_type=blank_type,
                original_word=original_word,
                hint=hint,
                reference_word=reference_word,
                reference_position=reference_position,
                status=BlankStatus.PENDING,
            )

            db.add(blank)
            db.flush()  # Get ID without committing

            logger.info(
                f"Created blank {blank.id} at position {position} "
                f"type={blank_type} word='{original_word}'"
            )

            return (blank, None)

        except Exception as e:
            logger.error(f"Error creating blank from suggestion: {e}")
            return (None, str(e))

    @staticmethod
    def create_blanks_from_suggestions(
        db: Session,
        madlib: MadLib,
        suggestions: list[dict],
    ) -> tuple[list[Blank], list[str]]:
        """
        Create multiple blanks from AI suggestions.

        Args:
            db: Database session
            madlib: The MadLib to add blanks to
            suggestions: List of suggestion dicts from AI

        Returns:
            Tuple of (created blanks, error messages)
        """
        created_blanks = []
        errors = []

        story_text = madlib.story.story_text

        for i, suggestion in enumerate(suggestions):
            blank, error = BlankSuggestionService.create_blank_from_suggestion(
                db, madlib.id, suggestion, story_text
            )

            if blank:
                created_blanks.append(blank)
            else:
                errors.append(f"Suggestion {i}: {error}")

        # Update madlib total_blanks count
        if created_blanks:
            madlib.total_blanks = len(created_blanks)
            db.commit()

            logger.info(
                f"Created {len(created_blanks)} blanks for madlib {madlib.id}, "
                f"{len(errors)} failed"
            )

        return (created_blanks, errors)
