"""Story elements parser and validator."""
import logging
import re
from typing import Optional

logger = logging.getLogger(__name__)


class StoryParser:
    """Parser for story elements and text."""

    @staticmethod
    def parse_story_elements(story_text: str) -> dict:
        """
        Parse story text to extract basic elements manually (fallback).

        This is a simple parser for when AI extraction is not available.

        Args:
            story_text: The story content

        Returns:
            Dictionary with story elements
        """
        # Extract sentences
        sentences = [s.strip() for s in re.split(r'[.!?]+', story_text) if s.strip()]

        # Basic element extraction
        elements = {
            "characters": [],
            "setting": {
                "time": "",
                "place": "",
                "atmosphere": ""
            },
            "plot": {
                "beginning": " ".join(sentences[:len(sentences)//3]) if sentences else "",
                "middle": " ".join(sentences[len(sentences)//3:2*len(sentences)//3]) if len(sentences) > 2 else "",
                "end": " ".join(sentences[2*len(sentences)//3:]) if len(sentences) > 2 else "",
            },
            "moral": "",
            "style": "narrative",
            "themes": []
        }

        # Try to identify character names (capitalized words that appear multiple times)
        words = story_text.split()
        capitalized_words = [w.strip('.,!?;:') for w in words if w and w[0].isupper() and len(w) > 1]
        word_counts = {}
        for word in capitalized_words:
            word_counts[word] = word_counts.get(word, 0) + 1

        # Characters are capitalized words that appear 2+ times and aren't common words
        common_words = {'The', 'A', 'An', 'And', 'But', 'Or', 'So', 'Then', 'Once', 'There', 'When', 'Where'}
        for word, count in word_counts.items():
            if count >= 2 and word not in common_words:
                elements["characters"].append({
                    "name": word,
                    "role": "main" if count > 3 else "supporting",
                    "description": f"Character in the story"
                })

        return elements

    @staticmethod
    def validate_story_elements(elements: dict) -> tuple[bool, list[str]]:
        """
        Validate story elements structure.

        Args:
            elements: Story elements dictionary

        Returns:
            Tuple of (is_valid, list of error messages)
        """
        errors = []

        # Check required top-level keys
        required_keys = ["characters", "setting", "plot", "moral"]
        for key in required_keys:
            if key not in elements:
                errors.append(f"Missing required key: {key}")

        # Validate characters
        if "characters" in elements:
            if not isinstance(elements["characters"], list):
                errors.append("Characters must be a list")
            elif len(elements["characters"]) == 0:
                errors.append("At least one character is required")
            else:
                for i, char in enumerate(elements["characters"]):
                    if not isinstance(char, dict):
                        errors.append(f"Character {i} must be a dictionary")
                    else:
                        if "name" not in char:
                            errors.append(f"Character {i} missing 'name'")
                        if "role" not in char:
                            errors.append(f"Character {i} missing 'role'")

        # Validate setting
        if "setting" in elements:
            if not isinstance(elements["setting"], dict):
                errors.append("Setting must be a dictionary")
            else:
                required_setting_keys = ["time", "place"]
                for key in required_setting_keys:
                    if key not in elements["setting"]:
                        errors.append(f"Setting missing '{key}'")

        # Validate plot
        if "plot" in elements:
            if not isinstance(elements["plot"], dict):
                errors.append("Plot must be a dictionary")
            else:
                required_plot_keys = ["beginning", "middle", "end"]
                for key in required_plot_keys:
                    if key not in elements["plot"]:
                        errors.append(f"Plot missing '{key}'")
                    elif not elements["plot"][key]:
                        errors.append(f"Plot {key} is empty")

        # Validate moral
        if "moral" in elements:
            if not isinstance(elements["moral"], str):
                errors.append("Moral must be a string")
            elif not elements["moral"].strip():
                errors.append("Moral is empty")

        return len(errors) == 0, errors

    @staticmethod
    def merge_story_elements(base: dict, updates: dict) -> dict:
        """
        Merge story element updates into base elements.

        Args:
            base: Base story elements
            updates: Updated elements (partial)

        Returns:
            Merged story elements
        """
        merged = base.copy()

        for key, value in updates.items():
            if key in merged and isinstance(merged[key], dict) and isinstance(value, dict):
                # Deep merge for dictionaries
                merged[key] = {**merged[key], **value}
            else:
                # Direct replacement for lists and other types
                merged[key] = value

        return merged

    @staticmethod
    def extract_themes(story_text: str, story_elements: dict) -> list[str]:
        """
        Extract potential themes from story.

        Args:
            story_text: Story content
            story_elements: Structured elements

        Returns:
            List of theme strings
        """
        themes = []

        # Common theme keywords
        theme_keywords = {
            "friendship": ["friend", "friendship", "together", "help"],
            "courage": ["brave", "courage", "fear", "scared"],
            "honesty": ["honest", "truth", "lie", "trust"],
            "kindness": ["kind", "kindness", "gentle", "caring"],
            "perseverance": ["try", "keep going", "never give up", "persist"],
            "family": ["family", "mother", "father", "brother", "sister"],
            "adventure": ["adventure", "explore", "journey", "quest"],
            "learning": ["learn", "lesson", "teach", "understand"],
        }

        story_lower = story_text.lower()

        for theme, keywords in theme_keywords.items():
            if any(keyword in story_lower for keyword in keywords):
                themes.append(theme)

        # Also check moral for theme hints
        if "moral" in story_elements and story_elements["moral"]:
            moral_lower = story_elements["moral"].lower()
            for theme, keywords in theme_keywords.items():
                if theme not in themes and any(keyword in moral_lower for keyword in keywords):
                    themes.append(theme)

        return themes[:5]  # Return top 5 themes

    @staticmethod
    def calculate_story_complexity(story_text: str) -> str:
        """
        Calculate story complexity level.

        Args:
            story_text: Story content

        Returns:
            Complexity level: "simple", "moderate", "complex"
        """
        word_count = len(story_text.split())
        sentence_count = len([s for s in re.split(r'[.!?]+', story_text) if s.strip()])

        avg_sentence_length = word_count / max(sentence_count, 1)

        if avg_sentence_length < 8 and word_count < 300:
            return "simple"
        elif avg_sentence_length < 12 and word_count < 600:
            return "moderate"
        else:
            return "complex"


story_parser = StoryParser()
