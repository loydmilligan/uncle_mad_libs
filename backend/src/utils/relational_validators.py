"""
Relational blank validators for rhyme, homophone, synonym, and antonym checking.

These validators help determine if a submitted word correctly satisfies
the relational requirement for blanks that reference other words in the story.
"""
import logging
from typing import Optional

import pronouncing

from ..integrations.claude_client import ClaudeClient

logger = logging.getLogger(__name__)


class RhymeChecker:
    """Check if two words rhyme using the pronouncing library."""

    @staticmethod
    def rhymes_with(word1: str, word2: str) -> bool:
        """
        Check if word1 rhymes with word2.

        Uses the CMU Pronouncing Dictionary for accurate phonetic matching.

        Args:
            word1: The word to check
            word2: The reference word to rhyme with

        Returns:
            True if the words rhyme, False otherwise
        """
        word1 = word1.lower().strip()
        word2 = word2.lower().strip()

        if word1 == word2:
            return False  # Same word doesn't count as a rhyme

        # Get rhymes for word2
        rhymes = pronouncing.rhymes(word2)

        return word1 in rhymes

    @staticmethod
    def get_rhyming_suggestions(word: str, limit: int = 10) -> list[str]:
        """
        Get rhyming word suggestions for educational content.

        Args:
            word: The word to find rhymes for
            limit: Maximum number of suggestions

        Returns:
            List of rhyming words
        """
        word = word.lower().strip()
        rhymes = pronouncing.rhymes(word)
        return rhymes[:limit]


class HomophoneChecker:
    """Check if two words are homophones (sound the same)."""

    @staticmethod
    def is_homophone(word1: str, word2: str) -> bool:
        """
        Check if word1 is a homophone of word2 (sounds the same).

        Uses phonetic representations from the CMU dictionary.

        Args:
            word1: The word to check
            word2: The reference word

        Returns:
            True if the words are homophones, False otherwise
        """
        word1 = word1.lower().strip()
        word2 = word2.lower().strip()

        if word1 == word2:
            return True  # Same word is technically a homophone

        # Get pronunciations
        phones1 = pronouncing.phones_for_word(word1)
        phones2 = pronouncing.phones_for_word(word2)

        if not phones1 or not phones2:
            # If pronunciations not found, fall back to simple check
            logger.warning(
                f"Pronunciation not found for {word1} or {word2}, using fallback"
            )
            return False

        # Check if any pronunciation matches
        return any(p1 == p2 for p1 in phones1 for p2 in phones2)

    @staticmethod
    def get_common_homophones(word: str) -> list[str]:
        """
        Get common homophones for educational content.

        Note: The pronouncing library doesn't have a built-in homophone list,
        so this is a simple implementation using pronunciation matching.

        Args:
            word: The word to find homophones for

        Returns:
            List of homophones (may be empty)
        """
        # This is a simplified implementation
        # A production system would use a dedicated homophone database
        word = word.lower().strip()
        phones = pronouncing.phones_for_word(word)

        if not phones:
            return []

        # For now, return empty list - homophones require a dedicated database
        # This could be enhanced with a homophone dictionary
        return []


class SemanticChecker:
    """Check synonyms and antonyms using Claude AI."""

    def __init__(self, claude_client: Optional[ClaudeClient] = None):
        """
        Initialize semantic checker.

        Args:
            claude_client: Claude API client (creates new one if not provided)
        """
        self.claude_client = claude_client or ClaudeClient()

    async def is_synonym(self, word1: str, word2: str) -> tuple[bool, str]:
        """
        Check if word1 is a synonym of word2 using AI.

        Args:
            word1: The word to check
            word2: The reference word

        Returns:
            Tuple of (is_synonym, explanation)
        """
        prompt = f"""Are "{word1}" and "{word2}" synonyms?

Respond with ONLY "YES" or "NO", followed by a brief explanation.

Format:
YES - [brief explanation]
or
NO - [brief explanation]"""

        try:
            response = await self.claude_client.create_message_async(
                messages=[{"role": "user", "content": prompt}],
                temperature=0.3,
                max_tokens=100,
            )

            content = response.content[0].text.strip()
            is_synonym = content.startswith("YES")
            explanation = content.split("-", 1)[1].strip() if "-" in content else content

            return (is_synonym, explanation)

        except Exception as e:
            logger.error(f"Error checking synonym: {e}")
            return (False, "Unable to verify synonym relationship")

    async def is_antonym(self, word1: str, word2: str) -> tuple[bool, str]:
        """
        Check if word1 is an antonym of word2 using AI.

        Args:
            word1: The word to check
            word2: The reference word

        Returns:
            Tuple of (is_antonym, explanation)
        """
        prompt = f"""Are "{word1}" and "{word2}" antonyms (opposites)?

Respond with ONLY "YES" or "NO", followed by a brief explanation.

Format:
YES - [brief explanation]
or
NO - [brief explanation]"""

        try:
            response = await self.claude_client.create_message_async(
                messages=[{"role": "user", "content": prompt}],
                temperature=0.3,
                max_tokens=100,
            )

            content = response.content[0].text.strip()
            is_antonym = content.startswith("YES")
            explanation = content.split("-", 1)[1].strip() if "-" in content else content

            return (is_antonym, explanation)

        except Exception as e:
            logger.error(f"Error checking antonym: {e}")
            return (False, "Unable to verify antonym relationship")

    async def get_synonym_suggestions(self, word: str, limit: int = 5) -> list[str]:
        """
        Get synonym suggestions for educational content.

        Args:
            word: The word to find synonyms for
            limit: Maximum number of suggestions

        Returns:
            List of synonyms
        """
        prompt = f"""Provide {limit} common synonyms for the word "{word}".

Respond with ONLY a comma-separated list of words, no explanations.

Example format: happy, joyful, cheerful, glad, pleased"""

        try:
            response = await self.claude_client.create_message_async(
                messages=[{"role": "user", "content": prompt}],
                temperature=0.5,
                max_tokens=100,
            )

            content = response.content[0].text.strip()
            synonyms = [s.strip() for s in content.split(",")]
            return synonyms[:limit]

        except Exception as e:
            logger.error(f"Error getting synonym suggestions: {e}")
            return []

    async def get_antonym_suggestions(self, word: str, limit: int = 5) -> list[str]:
        """
        Get antonym suggestions for educational content.

        Args:
            word: The word to find antonyms for
            limit: Maximum number of suggestions

        Returns:
            List of antonyms
        """
        prompt = f"""Provide {limit} common antonyms (opposites) for the word "{word}".

Respond with ONLY a comma-separated list of words, no explanations.

Example format: hot, warm, burning, heated, scorching"""

        try:
            response = await self.claude_client.create_message_async(
                messages=[{"role": "user", "content": prompt}],
                temperature=0.5,
                max_tokens=100,
            )

            content = response.content[0].text.strip()
            antonyms = [a.strip() for a in content.split(",")]
            return antonyms[:limit]

        except Exception as e:
            logger.error(f"Error getting antonym suggestions: {e}")
            return []
