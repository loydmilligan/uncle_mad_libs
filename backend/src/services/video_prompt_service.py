"""Video prompt generation service for creating engaging AI video prompts."""
import logging
from typing import Dict
from uuid import UUID

from sqlalchemy.orm import Session

from ..models import Blank, WordSubmission
from ..models.enums import BlankType

logger = logging.getLogger(__name__)


class VideoPromptService:
    """
    Service for generating creative AI video prompts.

    Creates engaging, age-appropriate prompts for Runway Gen-3 based on:
    - The submitted word
    - Word type (noun, verb, adjective, etc.)
    - Story context
    - Educational goals
    """

    # Style presets for different video types
    CARTOON_STYLES = {
        "pixar": "Pixar-style 3D animation with vibrant colors and expressive characters",
        "anime": "Colorful anime-style animation with dynamic movement",
        "classic": "Classic Disney-style 2D animation with fluid motion",
        "simple": "Simple, clean cartoon style perfect for young children",
    }

    # Scene templates for different blank types
    SCENE_TEMPLATES = {
        BlankType.NOUN: "Show a {word} in a magical, colorful world. The {word} should be the main focus, animated and full of personality.",
        BlankType.PROPER_NOUN: "Introduce {word}, a friendly character in a vibrant cartoon world. {word} waves hello with a big smile.",
        BlankType.VERB: "Animated scene of someone {word}ing in a fun, exaggerated cartoon style. Show the action clearly and energetically.",
        BlankType.ADJECTIVE: "Demonstrate what {word} means through a colorful scene. Show something that is very {word} in an obvious, fun way.",
        BlankType.ADVERB: "Show an action being done {word}. The movement should clearly demonstrate the meaning in an entertaining way.",
        BlankType.INTERJECTION: "A character enthusiastically says '{word}!' with exaggerated expressions and reactions.",
        BlankType.INTERROGATIVE: "A curious character asks '{word}?' with questioning gestures and animated expressions.",
        BlankType.HOMOPHONE: "Split screen showing both meanings of '{word}' - make the difference clear and entertaining.",
        BlankType.SYNONYM: "Show '{word}' and its meaning through parallel animated scenes that look similar.",
        BlankType.ANTONYM: "Contrast '{word}' with its opposite using side-by-side animated comparisons.",
        BlankType.RHYME: "Musical scene where '{word}' bounces and rhymes, with visual rhythm and playful movement.",
    }

    @classmethod
    def generate_prompt(
        cls,
        db: Session,
        word_submission: WordSubmission,
    ) -> str:
        """
        Generate a creative video prompt for Runway Gen-3.

        Args:
            db: Database session
            word_submission: The word submission to create a video for

        Returns:
            Detailed video generation prompt

        Raises:
            ValueError: If required data is missing
        """
        # Get the blank and its context
        blank = db.query(Blank).filter(Blank.id == word_submission.blank_id).first()
        if not blank:
            raise ValueError(f"Blank {word_submission.blank_id} not found")

        word = word_submission.word
        blank_type = blank.blank_type

        # Get the base scene template
        scene_template = cls.SCENE_TEMPLATES.get(
            blank_type,
            "Show '{word}' in a fun, colorful cartoon scene that helps children understand the word.",
        )

        # Format the scene with the actual word
        scene_description = scene_template.format(word=word)

        # Build the complete prompt
        style = cls.CARTOON_STYLES["simple"]  # Use simple style for consistency

        prompt = f"""{style}. {scene_description}

Environment: Bright, cheerful colors with soft lighting. Clean, uncluttered background.
Characters: If people/animals appear, they should be friendly, expressive, and age-appropriate (5-10 years old audience).
Animation: Smooth, clear movements that emphasize the word's meaning.
Mood: Joyful, educational, and engaging for young children.
Camera: Medium shot focusing on the main subject.
Duration: 5 seconds of continuous, looping animation."""

        logger.info(
            f"Generated video prompt for word '{word}' (type: {blank_type}): {len(prompt)} chars"
        )

        return prompt

    @classmethod
    def generate_metadata(
        cls,
        db: Session,
        word_submission: WordSubmission,
        blank: Blank,
    ) -> Dict:
        """
        Generate metadata for video generation tracking.

        Args:
            db: Database session
            word_submission: The word submission
            blank: The blank being filled

        Returns:
            Metadata dictionary with video generation details
        """
        # Get story context if available
        story_context = ""
        if blank.madlib and blank.madlib.story:
            story = blank.madlib.story
            story_context = f"{story.title} - {story.story_type.value}"

        metadata = {
            "word": word_submission.word,
            "blank_type": blank.blank_type.value,
            "context": story_context,
            "style": "simple",  # Cartoon style used
            "characters": [],  # Will be populated based on story elements
            "scene_description": cls.SCENE_TEMPLATES.get(
                blank.blank_type,
                "Educational cartoon scene",
            ).format(word=word_submission.word),
        }

        # Add relational word context for special blank types
        if blank.blank_type in (
            BlankType.HOMOPHONE,
            BlankType.SYNONYM,
            BlankType.ANTONYM,
            BlankType.RHYME,
        ):
            if blank.reference_word:
                metadata["reference_word"] = blank.reference_word
                metadata["relationship_type"] = blank.blank_type.value

        return metadata

    @classmethod
    def estimate_video_duration(cls, blank_type: BlankType) -> int:
        """
        Estimate appropriate video duration based on blank type.

        Args:
            blank_type: Type of blank

        Returns:
            Duration in seconds (default: 5)
        """
        # Most videos are 5 seconds
        # Could be extended for complex relational words
        durations = {
            BlankType.HOMOPHONE: 6,  # Slightly longer to show both meanings
            BlankType.ANTONYM: 6,  # Longer to show contrast
            BlankType.SYNONYM: 5,
            BlankType.RHYME: 5,
        }

        return durations.get(blank_type, 5)

    @classmethod
    def generate_prompt_for_custom_word(
        cls,
        db: Session,
        word: str,
        blank: Blank,
    ) -> str:
        """
        Generate a creative video prompt for Uncle Mat custom words.

        This is used when Uncle Mat creates a custom word (e.g., by combining
        Libber submissions or typing their own word).

        Args:
            db: Database session
            word: The custom word to create a video for
            blank: The blank this word fills

        Returns:
            Detailed video generation prompt

        Raises:
            ValueError: If required data is missing
        """
        blank_type = blank.blank_type

        # Get the base scene template
        scene_template = cls.SCENE_TEMPLATES.get(
            blank_type,
            "Show '{word}' in a fun, colorful cartoon scene that helps children understand the word.",
        )

        # Format the scene with the actual word
        scene_description = scene_template.format(word=word)

        # Build the complete prompt
        style = cls.CARTOON_STYLES["simple"]  # Use simple style for consistency

        prompt = f"""{style}. {scene_description}

Environment: Bright, cheerful colors with soft lighting. Clean, uncluttered background.
Characters: If people/animals appear, they should be friendly, expressive, and age-appropriate (5-10 years old audience).
Animation: Smooth, clear movements that emphasize the word's meaning.
Mood: Joyful, educational, and engaging for young children.
Camera: Medium shot focusing on the main subject.
Duration: 5 seconds of continuous, looping animation."""

        logger.info(
            f"Generated video prompt for custom word '{word}' (type: {blank_type}): {len(prompt)} chars"
        )

        return prompt

    @classmethod
    def validate_prompt(cls, prompt: str) -> bool:
        """
        Validate that a prompt is suitable for video generation.

        Args:
            prompt: The video prompt to validate

        Returns:
            True if valid, False otherwise
        """
        if not prompt or len(prompt) < 50:
            logger.warning("Prompt too short")
            return False

        if len(prompt) > 2000:
            logger.warning("Prompt too long")
            return False

        # Check for required elements
        required_keywords = ["cartoon", "animated", "colorful"]
        if not any(keyword in prompt.lower() for keyword in required_keywords):
            logger.warning("Prompt missing visual style keywords")
            return False

        return True
