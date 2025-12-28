"""Story validation service."""
import logging
import re
from typing import Optional

logger = logging.getLogger(__name__)


class ValidationService:
    """Service for validating story content and elements."""

    # Content moderation keywords (basic - would use AI in production)
    # Note: Very restrictive list - many words like "kill", "hate", "stupid" can appear
    # in appropriate educational contexts. In production, use AI-based moderation.
    INAPPROPRIATE_KEYWORDS = {
        "blood", "weapon"
    }

    MIN_STORY_LENGTH = 100  # characters
    MAX_STORY_LENGTH = 10000  # characters
    MIN_TITLE_LENGTH = 3
    MAX_TITLE_LENGTH = 200

    @staticmethod
    def validate_story_text(story_text: str) -> tuple[bool, list[str]]:
        """
        Validate story text content.

        Args:
            story_text: The story content

        Returns:
            Tuple of (is_valid, list of errors)
        """
        errors = []

        if not story_text or not story_text.strip():
            errors.append("Story text is required")
            return False, errors

        length = len(story_text)

        if length < ValidationService.MIN_STORY_LENGTH:
            errors.append(f"Story is too short (minimum {ValidationService.MIN_STORY_LENGTH} characters)")

        if length > ValidationService.MAX_STORY_LENGTH:
            errors.append(f"Story is too long (maximum {ValidationService.MAX_STORY_LENGTH} characters)")

        # Check for inappropriate content (basic check)
        story_lower = story_text.lower()
        found_inappropriate = []
        for keyword in ValidationService.INAPPROPRIATE_KEYWORDS:
            if keyword in story_lower:
                found_inappropriate.append(keyword)

        if found_inappropriate:
            errors.append(f"Story contains inappropriate keywords: {', '.join(found_inappropriate)}")

        return len(errors) == 0, errors

    @staticmethod
    def validate_title(title: str) -> tuple[bool, list[str]]:
        """
        Validate story title.

        Args:
            title: Story title

        Returns:
            Tuple of (is_valid, list of errors)
        """
        errors = []

        if not title or not title.strip():
            errors.append("Title is required")
            return False, errors

        length = len(title)

        if length < ValidationService.MIN_TITLE_LENGTH:
            errors.append(f"Title is too short (minimum {ValidationService.MIN_TITLE_LENGTH} characters)")

        if length > ValidationService.MAX_TITLE_LENGTH:
            errors.append(f"Title is too long (maximum {ValidationService.MAX_TITLE_LENGTH} characters)")

        return len(errors) == 0, errors

    @staticmethod
    def validate_story_elements(elements: dict) -> tuple[bool, list[str]]:
        """
        Validate story elements structure and content.

        Args:
            elements: Story elements dictionary

        Returns:
            Tuple of (is_valid, list of errors)
        """
        errors = []

        # Check required keys
        required_keys = ["characters", "setting", "plot", "moral"]
        for key in required_keys:
            if key not in elements:
                errors.append(f"Missing required element: {key}")

        # Validate characters
        if "characters" in elements:
            characters = elements["characters"]
            if not isinstance(characters, list):
                errors.append("Characters must be a list")
            elif len(characters) == 0:
                errors.append("At least one character is required")
            else:
                for i, char in enumerate(characters):
                    if not isinstance(char, dict):
                        errors.append(f"Character {i} must be a dictionary")
                        continue

                    if "name" not in char or not char["name"]:
                        errors.append(f"Character {i} missing name")

                    if "role" not in char:
                        errors.append(f"Character {i} missing role")
                    elif char["role"] not in ["main", "antagonist", "supporting"]:
                        errors.append(f"Character {i} has invalid role: {char['role']}")

        # Validate setting
        if "setting" in elements:
            setting = elements["setting"]
            if not isinstance(setting, dict):
                errors.append("Setting must be a dictionary")
            else:
                if "time" not in setting or not setting["time"]:
                    errors.append("Setting missing time")
                if "place" not in setting or not setting["place"]:
                    errors.append("Setting missing place")

        # Validate plot
        if "plot" in elements:
            plot = elements["plot"]
            if not isinstance(plot, dict):
                errors.append("Plot must be a dictionary")
            else:
                for part in ["beginning", "middle", "end"]:
                    if part not in plot or not plot[part]:
                        errors.append(f"Plot missing {part}")
                    elif len(plot[part]) < 20:
                        errors.append(f"Plot {part} is too short")

        # Validate moral
        if "moral" in elements:
            moral = elements["moral"]
            if not isinstance(moral, str):
                errors.append("Moral must be a string")
            elif not moral.strip():
                errors.append("Moral is empty")
            elif len(moral) < 10:
                errors.append("Moral is too short (minimum 10 characters)")

        return len(errors) == 0, errors

    @staticmethod
    def validate_complete_story(
        title: str,
        story_text: str,
        story_elements: dict,
    ) -> tuple[bool, list[str]]:
        """
        Validate a complete story (title, text, and elements).

        Args:
            title: Story title
            story_text: Story content
            story_elements: Structured elements

        Returns:
            Tuple of (is_valid, list of all errors)
        """
        all_errors = []

        # Validate title
        title_valid, title_errors = ValidationService.validate_title(title)
        all_errors.extend(title_errors)

        # Validate text
        text_valid, text_errors = ValidationService.validate_story_text(story_text)
        all_errors.extend(text_errors)

        # Validate elements
        elements_valid, elements_errors = ValidationService.validate_story_elements(story_elements)
        all_errors.extend(elements_errors)

        return len(all_errors) == 0, all_errors

    @staticmethod
    def check_age_appropriateness(story_text: str, target_age: int = 7) -> tuple[bool, str]:
        """
        Check if story is age-appropriate.

        Args:
            story_text: Story content
            target_age: Target age (default 7, middle of 5-10 range)

        Returns:
            Tuple of (is_appropriate, reason)
        """
        # Simple checks (would use AI in production)

        # Check for complex words
        words = story_text.split()
        long_words = [w for w in words if len(w) > 12]

        if len(long_words) / max(len(words), 1) > 0.1:
            return False, "Story contains too many complex words for target age"

        # Check sentence complexity
        sentences = [s.strip() for s in re.split(r'[.!?]+', story_text) if s.strip()]
        avg_sentence_length = len(words) / max(len(sentences), 1)

        if avg_sentence_length > 15:
            return False, "Sentences are too long for target age"

        return True, "Story appears age-appropriate"

    @staticmethod
    def suggest_improvements(story_text: str, story_elements: dict) -> list[str]:
        """
        Suggest improvements for a story.

        Args:
            story_text: Story content
            story_elements: Structured elements

        Returns:
            List of suggestion strings
        """
        suggestions = []

        # Check character development
        if "characters" in story_elements:
            characters = story_elements["characters"]
            if len(characters) == 1:
                suggestions.append("Consider adding more characters to make the story richer")

            for char in characters:
                if "description" not in char or not char["description"]:
                    suggestions.append(f"Add description for character '{char.get('name', 'unnamed')}'")

        # Check plot structure
        if "plot" in story_elements:
            plot = story_elements["plot"]
            if all(len(plot.get(part, "")) < 50 for part in ["beginning", "middle", "end"]):
                suggestions.append("Expand the plot sections for better story flow")

        # Check for dialogue
        if '"' not in story_text and "'" not in story_text:
            suggestions.append("Consider adding dialogue to make the story more engaging")

        # Check for descriptive language
        adjective_count = len(re.findall(r'\b(beautiful|wonderful|amazing|terrible|scary|happy|sad)\b', story_text.lower()))
        if adjective_count < 3:
            suggestions.append("Add more descriptive words to bring the story to life")

        return suggestions


validation_service = ValidationService()
