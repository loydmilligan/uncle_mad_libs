"""
Text tokenizer utility for extracting words with character positions.

This module provides functionality to parse story text into a searchable
word list with exact character positions, enabling reliable word replacement.
"""
import re
from typing import List, TypedDict


class WordToken(TypedDict):
    """A single word token with position information."""
    index: int       # 0-based word index
    word: str        # The actual word
    start: int       # Character start position (inclusive)
    end: int         # Character end position (exclusive)


def tokenize_story(text: str) -> List[WordToken]:
    """
    Tokenize story text into words with character positions.

    This function parses story text and extracts each word along with its
    exact character positions. Words include letters, numbers, and apostrophes
    (for contractions like "don't" or possessives like "child's").

    Args:
        text: The story text to tokenize

    Returns:
        List of WordToken dictionaries with index, word, start, and end positions

    Example:
        >>> tokenize_story("Once upon a time")
        [
            {"index": 0, "word": "Once", "start": 0, "end": 4},
            {"index": 1, "word": "upon", "start": 5, "end": 9},
            {"index": 2, "word": "a", "start": 10, "end": 11},
            {"index": 3, "word": "time", "start": 12, "end": 16},
        ]

        >>> tokenize_story("The knight's castle")
        [
            {"index": 0, "word": "The", "start": 0, "end": 3},
            {"index": 1, "word": "knight's", "start": 4, "end": 12},
            {"index": 2, "word": "castle", "start": 13, "end": 19},
        ]
    """
    tokens: List[WordToken] = []

    # Match words: sequences of letters, numbers, and apostrophes
    # This handles contractions (don't, isn't) and possessives (child's)
    pattern = r"\b[\w']+\b"

    for idx, match in enumerate(re.finditer(pattern, text)):
        tokens.append({
            "index": idx,
            "word": match.group(),
            "start": match.start(),
            "end": match.end(),
        })

    return tokens


def get_word_at_index(tokens: List[WordToken], index: int) -> WordToken | None:
    """
    Get the token at a specific word index.

    Args:
        tokens: List of word tokens
        index: Word index to retrieve

    Returns:
        WordToken at the index, or None if index is out of bounds
    """
    if 0 <= index < len(tokens):
        return tokens[index]
    return None


def find_word_occurrences(tokens: List[WordToken], word: str) -> List[WordToken]:
    """
    Find all occurrences of a specific word in the token list.

    Args:
        tokens: List of word tokens
        word: Word to search for (case-insensitive)

    Returns:
        List of tokens matching the word
    """
    word_lower = word.lower()
    return [t for t in tokens if t["word"].lower() == word_lower]
