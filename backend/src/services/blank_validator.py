"""
Blank Validation Service for validating word submissions.

Handles validation of both traditional parts of speech and relational blanks
(rhyme, homophone, synonym, antonym) with soft validation hints.
"""
import logging
from typing import Optional

from ..models.enums import BlankType
from ..utils.relational_validators import RhymeChecker, HomophoneChecker, SemanticChecker

logger = logging.getLogger(__name__)


class BlankValidator:
    """Service for validating word submissions against blank requirements."""

    def __init__(self):
        """Initialize validator with relational checkers."""
        self.rhyme_checker = RhymeChecker()
        self.homophone_checker = HomophoneChecker()
        self.semantic_checker = SemanticChecker()

    async def validate_word(
        self,
        word: str,
        blank_type: BlankType,
        reference_word: Optional[str] = None,
        original_word: Optional[str] = None,
    ) -> tuple[bool, str, list[str]]:
        """
        Validate a submitted word against blank requirements.

        This performs soft validation - it provides hints and suggestions
        but does not strictly enforce correctness. The goal is educational
        feedback, not hard rejection.

        Args:
            word: The submitted word to validate
            blank_type: The type of blank
            reference_word: Reference word for relational blanks
            original_word: The original word that was replaced

        Returns:
            Tuple of (is_valid, feedback_message, suggestions)
            - is_valid: True if word passes validation
            - feedback_message: Explanation for validation result
            - suggestions: List of alternative word suggestions
        """
        word = word.strip().lower()

        # Traditional parts of speech
        if blank_type == BlankType.NOUN:
            return await self._validate_noun(word)
        elif blank_type == BlankType.PROPER_NOUN:
            return await self._validate_proper_noun(word)
        elif blank_type == BlankType.VERB:
            return await self._validate_verb(word)
        elif blank_type == BlankType.ADJECTIVE:
            return await self._validate_adjective(word)
        elif blank_type == BlankType.ADVERB:
            return await self._validate_adverb(word)
        elif blank_type == BlankType.INTERJECTION:
            return await self._validate_interjection(word)
        elif blank_type == BlankType.INTERROGATIVE:
            return await self._validate_interrogative(word)

        # Relational blanks
        elif blank_type == BlankType.RHYME:
            return await self._validate_rhyme(word, reference_word)
        elif blank_type == BlankType.HOMOPHONE:
            return await self._validate_homophone(word, reference_word)
        elif blank_type == BlankType.SYNONYM:
            return await self._validate_synonym(word, reference_word)
        elif blank_type == BlankType.ANTONYM:
            return await self._validate_antonym(word, reference_word)

        return (False, f"Unknown blank type: {blank_type}", [])

    async def _validate_noun(self, word: str) -> tuple[bool, str, list[str]]:
        """Validate noun (person, place, or thing)."""
        # Soft validation - accept most words
        # Could use NLP library for POS tagging, but for now accept all
        return (
            True,
            f"'{word}' is a great choice for a noun!",
            []
        )

    async def _validate_proper_noun(self, word: str) -> tuple[bool, str, list[str]]:
        """Validate proper noun (name that should be capitalized)."""
        # Check if first letter is capitalized (soft check)
        if word[0].isupper():
            return (True, f"'{word}' is a proper noun - great job capitalizing it!", [])
        else:
            return (
                True,
                f"Hint: '{word}' might be better as '{word.capitalize()}' since it's a name!",
                [word.capitalize()]
            )

    async def _validate_verb(self, word: str) -> tuple[bool, str, list[str]]:
        """Validate verb (action word)."""
        # Soft validation - accept most words
        return (
            True,
            f"'{word}' is a good action word!",
            []
        )

    async def _validate_adjective(self, word: str) -> tuple[bool, str, list[str]]:
        """Validate adjective (describing word)."""
        # Soft validation
        return (
            True,
            f"'{word}' is a nice describing word!",
            []
        )

    async def _validate_adverb(self, word: str) -> tuple[bool, str, list[str]]:
        """Validate adverb (word describing how something is done)."""
        # Many adverbs end in -ly (soft hint)
        if word.endswith('ly'):
            return (True, f"'{word}' is a great adverb!", [])
        else:
            return (
                True,
                f"'{word}' works! Many adverbs end in '-ly' like 'quickly' or 'softly'.",
                []
            )

    async def _validate_interjection(self, word: str) -> tuple[bool, str, list[str]]:
        """Validate interjection (exclamation)."""
        # Accept any word
        return (
            True,
            f"'{word}' is an exciting exclamation!",
            []
        )

    async def _validate_interrogative(self, word: str) -> tuple[bool, str, list[str]]:
        """Validate interrogative (question word)."""
        # Common question words
        common_interrogatives = ['who', 'what', 'when', 'where', 'why', 'how', 'which']

        if word in common_interrogatives:
            return (True, f"'{word}' is a perfect question word!", [])
        else:
            return (
                True,
                f"'{word}' is creative! Common question words include: {', '.join(common_interrogatives)}",
                common_interrogatives
            )

    async def _validate_rhyme(
        self,
        word: str,
        reference_word: Optional[str]
    ) -> tuple[bool, str, list[str]]:
        """Validate that word rhymes with reference word."""
        if not reference_word:
            return (False, "Missing reference word for rhyme check", [])

        # Check if words rhyme
        if self.rhyme_checker.rhymes_with(word, reference_word):
            return (
                True,
                f"Excellent! '{word}' rhymes with '{reference_word}'!",
                []
            )
        else:
            # Get rhyming suggestions
            suggestions = self.rhyme_checker.get_rhyming_suggestions(reference_word, limit=5)
            return (
                True,  # Soft validation - still accept
                f"Hint: '{word}' doesn't quite rhyme with '{reference_word}'. Try words that sound similar at the end!",
                suggestions
            )

    async def _validate_homophone(
        self,
        word: str,
        reference_word: Optional[str]
    ) -> tuple[bool, str, list[str]]:
        """Validate that word is a homophone of reference word."""
        if not reference_word:
            return (False, "Missing reference word for homophone check", [])

        # Check if words are homophones
        if self.homophone_checker.is_homophone(word, reference_word):
            return (
                True,
                f"Perfect! '{word}' sounds just like '{reference_word}'!",
                []
            )
        else:
            return (
                True,  # Soft validation
                f"Hint: '{word}' doesn't sound the same as '{reference_word}'. Homophones sound alike but are spelled differently!",
                []
            )

    async def _validate_synonym(
        self,
        word: str,
        reference_word: Optional[str]
    ) -> tuple[bool, str, list[str]]:
        """Validate that word is a synonym of reference word."""
        if not reference_word:
            return (False, "Missing reference word for synonym check", [])

        # Check using AI
        is_synonym, explanation = await self.semantic_checker.is_synonym(word, reference_word)

        if is_synonym:
            return (
                True,
                f"Great! '{word}' means about the same as '{reference_word}'. {explanation}",
                []
            )
        else:
            # Get synonym suggestions
            suggestions = await self.semantic_checker.get_synonym_suggestions(reference_word)
            return (
                True,  # Soft validation
                f"Hint: '{word}' isn't quite a synonym of '{reference_word}'. {explanation}",
                suggestions
            )

    async def _validate_antonym(
        self,
        word: str,
        reference_word: Optional[str]
    ) -> tuple[bool, str, list[str]]:
        """Validate that word is an antonym of reference word."""
        if not reference_word:
            return (False, "Missing reference word for antonym check", [])

        # Check using AI
        is_antonym, explanation = await self.semantic_checker.is_antonym(word, reference_word)

        if is_antonym:
            return (
                True,
                f"Excellent! '{word}' is the opposite of '{reference_word}'. {explanation}",
                []
            )
        else:
            # Get antonym suggestions
            suggestions = await self.semantic_checker.get_antonym_suggestions(reference_word)
            return (
                True,  # Soft validation
                f"Hint: '{word}' isn't quite the opposite of '{reference_word}'. {explanation}",
                suggestions
            )
