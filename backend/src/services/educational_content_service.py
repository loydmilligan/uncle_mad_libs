"""
Educational Content Generator for blank learning activities.

Generates definitions, examples, and mini-game data for each blank type,
with special handling for relational blanks that reference other words.
"""
import logging
from typing import Optional

from ..integrations.claude_client import ClaudeClient
from ..models.enums import BlankType
from ..utils.relational_validators import RhymeChecker, SemanticChecker

logger = logging.getLogger(__name__)


class EducationalContentService:
    """Service for generating educational content for blanks."""

    def __init__(self, claude_client: Optional[ClaudeClient] = None):
        """
        Initialize educational content service.

        Args:
            claude_client: Claude API client (creates new one if not provided)
        """
        self.claude_client = claude_client or ClaudeClient()
        self.rhyme_checker = RhymeChecker()
        self.semantic_checker = SemanticChecker()

    async def generate_content(
        self,
        blank_type: BlankType,
        original_word: str,
        reference_word: Optional[str] = None,
    ) -> dict:
        """
        Generate educational content for a blank.

        Args:
            blank_type: Type of the blank
            original_word: The original word being replaced
            reference_word: Reference word for relational blanks

        Returns:
            Dictionary with educational content:
            {
                "definition": str,
                "examples": [str],
                "reference_word": str (for relational),
                "mini_game_type": str,
                "mini_game_data": dict
            }
        """
        # Traditional parts of speech
        if blank_type == BlankType.NOUN:
            return await self._generate_noun_content(original_word)
        elif blank_type == BlankType.PROPER_NOUN:
            return await self._generate_proper_noun_content(original_word)
        elif blank_type == BlankType.VERB:
            return await self._generate_verb_content(original_word)
        elif blank_type == BlankType.ADJECTIVE:
            return await self._generate_adjective_content(original_word)
        elif blank_type == BlankType.ADVERB:
            return await self._generate_adverb_content(original_word)
        elif blank_type == BlankType.INTERJECTION:
            return await self._generate_interjection_content(original_word)
        elif blank_type == BlankType.INTERROGATIVE:
            return await self._generate_interrogative_content(original_word)

        # Relational blanks
        elif blank_type == BlankType.RHYME:
            return await self._generate_rhyme_content(original_word, reference_word)
        elif blank_type == BlankType.HOMOPHONE:
            return await self._generate_homophone_content(original_word, reference_word)
        elif blank_type == BlankType.SYNONYM:
            return await self._generate_synonym_content(original_word, reference_word)
        elif blank_type == BlankType.ANTONYM:
            return await self._generate_antonym_content(original_word, reference_word)

        return {
            "definition": f"A {blank_type.value}",
            "examples": [],
            "mini_game_type": "fill_in",
            "mini_game_data": {}
        }

    async def _generate_noun_content(self, original_word: str) -> dict:
        """Generate content for noun blank."""
        return {
            "definition": "A noun is a person, place, or thing. It names something you can see, touch, or think about.",
            "examples": ["dog", "park", "happiness", "teacher", "city"],
            "mini_game_type": "matching",
            "mini_game_data": {
                "task": "Match each noun to its category",
                "items": [
                    {"word": "doctor", "category": "person"},
                    {"word": "beach", "category": "place"},
                    {"word": "book", "category": "thing"}
                ]
            }
        }

    async def _generate_verb_content(self, original_word: str) -> dict:
        """Generate content for verb blank."""
        return {
            "definition": "A verb is an action word. It tells you what someone or something is doing.",
            "examples": ["run", "jump", "think", "laugh", "sleep"],
            "mini_game_type": "fill_in",
            "mini_game_data": {
                "task": "Fill in the blank with an action word",
                "sentence": "The cat likes to ___ around the house.",
                "answers": ["run", "jump", "play", "walk"]
            }
        }

    async def _generate_adjective_content(self, original_word: str) -> dict:
        """Generate content for adjective blank."""
        return {
            "definition": "An adjective is a describing word. It tells you what something is like.",
            "examples": ["big", "happy", "blue", "soft", "brave"],
            "mini_game_type": "multiple_choice",
            "mini_game_data": {
                "question": "Which word describes how something looks, feels, or seems?",
                "options": ["quickly", "beautiful", "running", "under"],
                "correct": "beautiful"
            }
        }

    async def _generate_adverb_content(self, original_word: str) -> dict:
        """Generate content for adverb blank."""
        return {
            "definition": "An adverb describes how something is done. Many adverbs end in '-ly'.",
            "examples": ["quickly", "softly", "happily", "carefully", "loudly"],
            "mini_game_type": "matching",
            "mini_game_data": {
                "task": "Match the adverb to how the action is done",
                "items": [
                    {"word": "quietly", "meaning": "without making noise"},
                    {"word": "slowly", "meaning": "not fast"},
                    {"word": "bravely", "meaning": "with courage"}
                ]
            }
        }

    async def _generate_proper_noun_content(self, original_word: str) -> dict:
        """Generate content for proper noun blank."""
        return {
            "definition": "A proper noun is a special name that starts with a capital letter, like names of people or places.",
            "examples": ["Sarah", "London", "Monday", "April", "Rover"],
            "mini_game_type": "multiple_choice",
            "mini_game_data": {
                "question": "Which word should start with a capital letter?",
                "options": ["dog", "paris", "happy", "book"],
                "correct": "paris"
            }
        }

    async def _generate_interjection_content(self, original_word: str) -> dict:
        """Generate content for interjection blank."""
        return {
            "definition": "An interjection is an exciting word or sound that shows strong feeling!",
            "examples": ["Wow", "Oh", "Yay", "Ouch", "Hooray"],
            "mini_game_type": "matching",
            "mini_game_data": {
                "task": "Match the interjection to the feeling",
                "items": [
                    {"word": "Yay", "feeling": "happiness"},
                    {"word": "Ouch", "feeling": "pain"},
                    {"word": "Wow", "feeling": "surprise"}
                ]
            }
        }

    async def _generate_interrogative_content(self, original_word: str) -> dict:
        """Generate content for interrogative blank."""
        return {
            "definition": "A question word helps you ask about something. It starts a question.",
            "examples": ["Who", "What", "When", "Where", "Why", "How"],
            "mini_game_type": "fill_in",
            "mini_game_data": {
                "task": "Choose the right question word",
                "question": "___ is your favorite color?",
                "options": ["What", "When", "Where"],
                "correct": "What"
            }
        }

    async def _generate_rhyme_content(
        self,
        original_word: str,
        reference_word: Optional[str]
    ) -> dict:
        """Generate content for rhyme blank."""
        if not reference_word:
            reference_word = original_word

        # Get rhyming words
        rhymes = self.rhyme_checker.get_rhyming_suggestions(reference_word, limit=8)

        return {
            "definition": f"A word that rhymes with '{reference_word}'. Rhyming words sound the same at the end.",
            "examples": rhymes[:5] if rhymes else ["cat-hat", "dog-log", "make-cake"],
            "reference_word": reference_word,
            "mini_game_type": "rhyme_matching",
            "mini_game_data": {
                "task": f"Find words that rhyme with '{reference_word}'",
                "reference_word": reference_word,
                "rhyming_words": rhymes[:4] if rhymes else [],
                "non_rhyming_words": ["happy", "blue", "fast", "small"]
            }
        }

    async def _generate_homophone_content(
        self,
        original_word: str,
        reference_word: Optional[str]
    ) -> dict:
        """Generate content for homophone blank."""
        if not reference_word:
            reference_word = original_word

        return {
            "definition": f"A word that sounds like '{reference_word}' but is spelled differently. Homophones sound the same!",
            "examples": ["to-two-too", "there-their", "write-right", "sea-see"],
            "reference_word": reference_word,
            "mini_game_type": "multiple_choice",
            "mini_game_data": {
                "question": f"Which word sounds like '{reference_word}'?",
                "reference_word": reference_word,
                "task": "Pick the word that sounds the same"
            }
        }

    async def _generate_synonym_content(
        self,
        original_word: str,
        reference_word: Optional[str]
    ) -> dict:
        """Generate content for synonym blank."""
        if not reference_word:
            reference_word = original_word

        # Get synonym suggestions
        synonyms = await self.semantic_checker.get_synonym_suggestions(reference_word)

        return {
            "definition": f"A word that means about the same as '{reference_word}'. Synonyms have similar meanings.",
            "examples": synonyms if synonyms else ["big-large", "happy-joyful", "fast-quick"],
            "reference_word": reference_word,
            "mini_game_type": "matching",
            "mini_game_data": {
                "task": f"Find words that mean the same as '{reference_word}'",
                "reference_word": reference_word,
                "synonyms": synonyms[:4] if synonyms else [],
                "non_synonyms": ["opposite", "different", "unrelated"]
            }
        }

    async def _generate_antonym_content(
        self,
        original_word: str,
        reference_word: Optional[str]
    ) -> dict:
        """Generate content for antonym blank."""
        if not reference_word:
            reference_word = original_word

        # Get antonym suggestions
        antonyms = await self.semantic_checker.get_antonym_suggestions(reference_word)

        return {
            "definition": f"A word that means the opposite of '{reference_word}'. Antonyms are opposites.",
            "examples": antonyms if antonyms else ["hot-cold", "big-small", "happy-sad"],
            "reference_word": reference_word,
            "mini_game_type": "matching",
            "mini_game_data": {
                "task": f"Find the opposite of '{reference_word}'",
                "reference_word": reference_word,
                "antonyms": antonyms[:4] if antonyms else [],
                "non_antonyms": ["similar", "related", "close"]
            }
        }
