"""
Context-based word matching algorithm for verified blank positions.

This module provides functionality to match AI suggestions to exact word
positions using surrounding context, eliminating reliance on AI-provided
position numbers which are unreliable.
"""
import logging
import re
from typing import List, Optional, TypedDict

from .tokenizer import WordToken, tokenize_story


logger = logging.getLogger(__name__)


class VerifiedBlank(TypedDict):
    """A blank with verified character positions."""
    id: str                          # Unique identifier (blank-{word_index})
    word_index: int                  # Verified word index in token list
    char_start: int                  # Character start position
    char_end: int                    # Character end position
    original_word: str               # The actual word from the story
    blank_type: str                  # Type of blank (noun, verb, etc.)
    context_before: str              # Text before the blank
    context_after: str               # Text after the blank
    hint: Optional[str]              # Hint for Libbers
    reference_word: Optional[str]    # Reference word for relational blanks
    reference_word_index: Optional[int]  # Word index of reference word
    confidence: float                # Match confidence (0-1)


def normalize_context(text: str) -> str:
    """
    Normalize context string for matching.

    Collapses whitespace and strips leading/trailing spaces.

    Args:
        text: Context string to normalize

    Returns:
        Normalized string
    """
    return ' '.join(text.split())


def find_word_in_context(
    story_text: str,
    tokens: List[WordToken],
    original_word: str,
    context_before: str,
    context_after: str,
) -> Optional[VerifiedBlank]:
    """
    Find the exact position of a word using surrounding context.

    This function uses the context provided by the AI to locate the exact
    word in the story. It's robust against AI position hallucinations
    because it matches on actual text content, not position numbers.

    Algorithm:
    1. Build search pattern: "{context_before} {word} {context_after}"
    2. Search for pattern in story text (case-insensitive)
    3. If found, calculate word position within the match
    4. Map character position to token index
    5. Verify the token matches the expected word

    Args:
        story_text: The full story text
        tokens: Pre-tokenized word list
        original_word: The word to find
        context_before: 2-5 words before the target word
        context_after: 2-5 words after the target word

    Returns:
        VerifiedBlank with exact positions, or None if not found
    """
    # Normalize contexts
    ctx_before = normalize_context(context_before)
    ctx_after = normalize_context(context_after)

    # Build search patterns (try multiple strategies)
    search_strategies = []

    # Strategy 1: Full context (before + word + after)
    if ctx_before and ctx_after:
        search_strategies.append(f"{ctx_before} {original_word} {ctx_after}")

    # Strategy 2: Just before + word
    if ctx_before:
        search_strategies.append(f"{ctx_before} {original_word}")

    # Strategy 3: Just word + after
    if ctx_after:
        search_strategies.append(f"{original_word} {ctx_after}")

    story_lower = story_text.lower()

    for pattern in search_strategies:
        pattern_lower = pattern.lower()
        match_start = story_lower.find(pattern_lower)

        if match_start != -1:
            # Calculate where the word starts within the match
            if ctx_before:
                word_offset = len(ctx_before) + 1  # +1 for space
            else:
                word_offset = 0

            word_start = match_start + word_offset
            word_end = word_start + len(original_word)

            # Find which token this corresponds to
            for token in tokens:
                # Check if the token overlaps with our calculated position
                if (token["start"] <= word_start < token["end"] or
                    token["start"] == word_start):
                    # Verify the word matches (case-insensitive)
                    if token["word"].lower() == original_word.lower():
                        return VerifiedBlank(
                            id=f"blank-{token['index']}",
                            word_index=token["index"],
                            char_start=token["start"],
                            char_end=token["end"],
                            original_word=token["word"],  # Use actual case from story
                            blank_type="",  # Set by caller
                            context_before=ctx_before,
                            context_after=ctx_after,
                            hint=None,
                            reference_word=None,
                            reference_word_index=None,
                            confidence=1.0,
                        )

    # Fallback: Try to find the word anywhere and use first occurrence
    # This handles cases where context doesn't match perfectly
    for token in tokens:
        if token["word"].lower() == original_word.lower():
            logger.warning(
                f"Used fallback matching for '{original_word}' - context didn't match exactly"
            )
            return VerifiedBlank(
                id=f"blank-{token['index']}",
                word_index=token["index"],
                char_start=token["start"],
                char_end=token["end"],
                original_word=token["word"],
                blank_type="",
                context_before=ctx_before,
                context_after=ctx_after,
                hint=None,
                reference_word=None,
                reference_word_index=None,
                confidence=0.7,  # Lower confidence for fallback
            )

    logger.warning(f"Could not find word '{original_word}' in story")
    return None


def process_ai_suggestions(
    story_text: str,
    ai_suggestions: List[dict],
) -> List[VerifiedBlank]:
    """
    Process AI suggestions and verify each one's position.

    Takes raw AI suggestions (which may have incorrect positions) and
    uses context matching to determine the actual character positions.

    Args:
        story_text: The full story text
        ai_suggestions: List of suggestions from AI with context fields

    Returns:
        List of verified blanks with exact positions

    Example:
        >>> suggestions = [
        ...     {
        ...         "original_word": "brave",
        ...         "blank_type": "adjective",
        ...         "context_before": "there lived a",
        ...         "context_after": "knight who",
        ...         "hint": "a word describing courage"
        ...     }
        ... ]
        >>> verified = process_ai_suggestions(story_text, suggestions)
        >>> verified[0]["char_start"]
        52
    """
    tokens = tokenize_story(story_text)
    verified: List[VerifiedBlank] = []
    seen_word_indices: set[int] = set()  # Track used positions to avoid duplicates

    for suggestion in ai_suggestions:
        original_word = suggestion.get("original_word", "")
        if not original_word:
            logger.warning("Skipping suggestion without original_word")
            continue

        result = find_word_in_context(
            story_text=story_text,
            tokens=tokens,
            original_word=original_word,
            context_before=suggestion.get("context_before", ""),
            context_after=suggestion.get("context_after", ""),
        )

        if result:
            # Check for duplicate positions
            if result["word_index"] in seen_word_indices:
                logger.info(
                    f"Skipping duplicate position {result['word_index']} for '{original_word}'"
                )
                continue

            seen_word_indices.add(result["word_index"])

            # Fill in remaining fields from AI suggestion
            result["blank_type"] = suggestion.get("blank_type", "word")
            result["hint"] = suggestion.get("hint")
            result["reference_word"] = suggestion.get("reference_word")

            # If there's a reference word, find its position too
            if result["reference_word"]:
                for token in tokens:
                    if token["word"].lower() == result["reference_word"].lower():
                        result["reference_word_index"] = token["index"]
                        break

            verified.append(result)
        else:
            logger.warning(
                f"Could not verify position for '{original_word}' - skipping"
            )

    # Sort by character position for consistent ordering
    verified.sort(key=lambda x: x["char_start"])

    logger.info(
        f"Verified {len(verified)} of {len(ai_suggestions)} AI suggestions"
    )

    return verified
