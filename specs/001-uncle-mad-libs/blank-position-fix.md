# Blank Position System - Problem Analysis & Solution

## Executive Summary

The current madlibization system has a critical bug where AI-suggested blanks do not correctly map to word positions in the story text. This causes:
1. Wrong words being replaced
2. All blanks activating at once instead of individually
3. Blanks being added alongside words instead of replacing them
4. "0 blanks suggested" display even when suggestions exist

This document provides a complete technical analysis and proposed solution.

---

## Table of Contents

1. [Current Architecture](#1-current-architecture)
2. [The Problem](#2-the-problem)
3. [Current Results vs Expected Results](#3-current-results-vs-expected-results)
4. [Root Cause Analysis](#4-root-cause-analysis)
5. [Proposed Solution](#5-proposed-solution)
6. [Implementation Plan](#6-implementation-plan)
7. [Data Flow Diagrams](#7-data-flow-diagrams)

---

## 1. Current Architecture

### 1.1 Data Flow Overview

```
┌──────────────┐     ┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│  Story Text  │ ──► │  AI Analysis │ ──► │   Zustand    │ ──► │   Preview    │
│  (Backend)   │     │  (Claude)    │     │   Store      │     │  Component   │
└──────────────┘     └──────────────┘     └──────────────┘     └──────────────┘
```

### 1.2 Key Files

| File | Purpose |
|------|---------|
| `backend/src/services/madlib_service.py` | AI story analysis |
| `backend/src/schemas/madlib.py` | BlankSuggestion schema |
| `frontend/src/store/madlibStore.ts` | State management |
| `frontend/src/components/story/LibberStylePreview.tsx` | Renders story with blanks |
| `frontend/src/components/story/BlankSuggestionList.tsx` | Checkbox selection UI |
| `shared/types/blank.ts` | TypeScript types |

### 1.3 Backend: AI Analysis Prompt

**File:** `backend/src/services/madlib_service.py` (lines 239-277)

```python
system_prompt = """You are an educational content expert helping create interactive mad libs for children aged 5-10.

Your task is to analyze a story and identify 10-20 words that would make good educational blanks.

You MUST suggest blanks of these types:
1. Traditional parts of speech: noun, proper_noun, verb, adjective, adverb, interjection, interrogative
2. Relational blanks (reference other words in the story):
   - rhyme: word that rhymes with another word in the story
   - homophone: word that sounds like another word in the story
   - synonym: word that means the same as another word in the story
   - antonym: word that is opposite of another word in the story

For relational blanks, you MUST identify the reference word and its position.

Respond ONLY with a JSON array in this exact format:
[
    {
        "position": 15,
        "original_word": "brave",
        "blank_type": "adjective",
        "context_before": "The ",
        "context_after": " knight rode",
        "hint": "a word describing courage",
        "reference_word": null,
        "reference_position": null
    }
]

Position is the word index (0-based) in the story text."""
```

### 1.4 Backend: BlankSuggestion Schema

**File:** `backend/src/schemas/madlib.py` (lines 90-107)

```python
class BlankSuggestion(BaseModel):
    """A suggested blank position from story analysis."""

    position: int = Field(..., description="Word position in story (0-indexed)")
    original_word: str = Field(..., description="The word to replace")
    blank_type: str = Field(..., description="Type of blank")
    context_before: str = Field(default="", description="Text before the blank")
    context_after: str = Field(default="", description="Text after the blank")
    hint: Optional[str] = Field(None, description="Hint for Libbers")
    reference_word: Optional[str] = Field(None, description="Reference word for relational blanks")
    reference_position: Optional[int] = Field(None, description="Position of reference word")
```

### 1.5 Frontend: BlankSuggestion Type

**File:** `shared/types/blank.ts` (lines 95-104)

```typescript
export interface BlankSuggestion {
  position: number;
  originalWord: string;
  blankType: string;
  contextBefore: string;
  contextAfter: string;
  hint?: string;
  referenceWord?: string;
  referencePosition?: number;
}
```

### 1.6 Frontend: LibberStylePreview Component

**File:** `frontend/src/components/story/LibberStylePreview.tsx` (lines 33-92)

```typescript
export const LibberStylePreview: React.FC<LibberStylePreviewProps> = ({
  title,
  storyText,
  suggestions,
  selectedIds,
}) => {
  // Process story text to insert blanks and highlights
  const processedContent = useMemo(() => {
    if (!storyText || suggestions.length === 0) {
      return [{ type: 'text' as const, content: storyText }];
    }

    // Sort suggestions by position (ascending) to process in order
    const sortedSuggestions = [...suggestions].sort((a, b) => a.position - b.position);

    const result: Array<...> = [];
    let lastIndex = 0;

    for (const suggestion of sortedSuggestions) {
      // Add text before this suggestion
      if (suggestion.position > lastIndex) {
        const textBefore = storyText.slice(lastIndex, suggestion.position);  // ❌ PROBLEM HERE
        if (textBefore) {
          result.push({ type: 'text', content: textBefore });
        }
      }

      const isSelected = selectedIds.has(suggestion.id);

      if (isSelected) {
        result.push({
          type: 'blank',
          wordType: suggestion.wordType,
          originalWord: suggestion.originalWord,
        });
      } else {
        result.push({
          type: 'suggestion',
          originalWord: suggestion.originalWord,
          wordType: suggestion.wordType,
        });
      }

      lastIndex = suggestion.position + suggestion.length;  // ❌ PROBLEM HERE
    }

    // Add remaining text after last suggestion
    if (lastIndex < storyText.length) {
      result.push({ type: 'text', content: storyText.slice(lastIndex) });
    }

    return result;
  }, [storyText, suggestions, selectedIds]);

  // ... rendering code
};
```

### 1.7 Frontend: Zustand Store Selection Logic

**File:** `frontend/src/store/madlibStore.ts` (lines 93-110)

```typescript
toggleBlankSelection: (blank) =>
  set((state) => {
    const isSelected = state.selectedBlanks.some(
      (b) => b.position === blank.position  // Uses position as unique identifier
    );

    if (isSelected) {
      return {
        selectedBlanks: state.selectedBlanks.filter(
          (b) => b.position !== blank.position
        ),
      };
    } else {
      return {
        selectedBlanks: [...state.selectedBlanks, blank],
      };
    }
  }),
```

---

## 2. The Problem

### 2.1 Core Issue: Position Type Mismatch

The system has a fundamental mismatch between what the AI provides and what the frontend expects:

| Component | `position` Meaning | Example |
|-----------|-------------------|---------|
| AI Prompt | **Word index** (0-based word count) | `"Once upon a time" → "time" is position 3` |
| Frontend LibberStylePreview | **Character offset** (byte position) | `"Once upon a time" → "time" is position 12` |

### 2.2 Why LLMs Can't Provide Accurate Positions

Large Language Models (including Claude) are **notoriously unreliable at counting**:

1. **Tokenization differs from characters**: LLMs process text as tokens, not characters
2. **No persistent memory**: Each token prediction is independent
3. **Hallucination**: Models often "guess" positions that seem reasonable but are wrong
4. **Variable accuracy**: Same prompt can return different positions for same word

**Example of AI position error:**
```
Story: "Once upon a time, in a land far away, there lived a brave knight."

AI Response: { "position": 12, "original_word": "brave" }

Actual positions:
- Word index of "brave": 11
- Character offset of "brave": 52

The AI was asked for word index but guessed 12 (wrong by 1).
The frontend used 12 as CHARACTER offset: storyText.slice(12, 17) = "a tim" ❌
```

### 2.3 Symptoms Observed

| Symptom | Cause |
|---------|-------|
| "0 blanks suggested" in toast | `analysisResults` not updated before toast shows |
| All blanks activate at once | Multiple suggestions have same/overlapping positions |
| Blanks added instead of replacing | Position doesn't match actual word location |
| Wrong words highlighted | Character offset vs word index mismatch |

---

## 3. Current Results vs Expected Results

### 3.1 Current Behavior (Broken)

**Story Text:**
```
"Once upon a time, in a land far away, there lived a brave knight."
```

**AI Suggests:**
```json
{ "position": 11, "original_word": "brave", "blank_type": "adjective" }
```

**What Frontend Does:**
```javascript
storyText.slice(11, 11 + 5)  // 11 = position, 5 = "brave".length
// Returns: "me, i" ❌ WRONG!
```

**Rendered Result:**
```
"Once upon a ti[BLANK]n a land far away, there lived a brave knight."
                ^^^^^ blank inserted at wrong location
                      "brave" still appears unchanged!
```

### 3.2 Expected Behavior (Goal)

**Story Text:**
```
"Once upon a time, in a land far away, there lived a brave knight."
```

**System Should:**
1. Pre-tokenize: `["Once", "upon", "a", "time", ..., "brave", "knight"]`
2. Map "brave" to: `{ wordIndex: 11, charStart: 52, charEnd: 57 }`
3. AI returns: `{ word: "brave", context: "lived a [brave] knight" }`
4. System verifies context, finds exact position

**Rendered Result:**
```
"Once upon a time, in a land far away, there lived a _______ knight."
                                                      ^^^^^^^
                                                      (adjective)
```

---

## 4. Root Cause Analysis

### 4.1 Issue 1: No Word Tokenization

The story text is never parsed into a searchable word list. Without this:
- No way to map word indices to character positions
- No way to verify AI suggestions are correct
- No unique identifier for each word occurrence

### 4.2 Issue 2: AI Position is Unreliable

The AI prompt asks for position but provides no way to verify:
- No validation that `position` points to `original_word`
- No fallback when position is wrong
- Context fields (`context_before`, `context_after`) are not used for verification

### 4.3 Issue 3: Frontend Assumes Character Offset

`LibberStylePreview.tsx` uses `storyText.slice(position, position + length)`:
- This assumes `position` is a character offset
- But AI provides word index (or a guess at it)
- Result: slicing at wrong location

### 4.4 Issue 4: Selection Uses Position as ID

The store uses `position` to identify blanks:
```typescript
const isSelected = state.selectedBlanks.some((b) => b.position === blank.position);
```

If multiple suggestions have same position (due to AI errors), toggling one affects all.

---

## 5. Proposed Solution

### 5.1 Overview

Implement a **verified position system** with these components:

```
┌──────────────┐     ┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│ Pre-tokenize │ ──► │ AI Analysis  │ ──► │   Context    │ ──► │   Verified   │
│    Story     │     │ (context-    │     │   Matching   │     │   Blanks     │
│              │     │  based)      │     │   Algorithm  │     │              │
└──────────────┘     └──────────────┘     └──────────────┘     └──────────────┘
```

### 5.2 Step 1: Pre-tokenize Story Text

Create a utility that parses story text into a word list with positions:

```python
# backend/src/utils/tokenizer.py

from typing import List, TypedDict
import re

class WordToken(TypedDict):
    index: int       # 0-based word index
    word: str        # The actual word
    start: int       # Character start position
    end: int         # Character end position

def tokenize_story(text: str) -> List[WordToken]:
    """
    Tokenize story text into words with character positions.

    Example:
        Input: "Once upon a time"
        Output: [
            {"index": 0, "word": "Once", "start": 0, "end": 4},
            {"index": 1, "word": "upon", "start": 5, "end": 9},
            {"index": 2, "word": "a", "start": 10, "end": 11},
            {"index": 3, "word": "time", "start": 12, "end": 16},
        ]
    """
    tokens = []
    # Match words (letters, numbers, apostrophes for contractions)
    pattern = r"\b[\w']+\b"

    for idx, match in enumerate(re.finditer(pattern, text)):
        tokens.append({
            "index": idx,
            "word": match.group(),
            "start": match.start(),
            "end": match.end(),
        })

    return tokens
```

### 5.3 Step 2: Modify AI Prompt (Context-Based)

Change the AI to return **context windows** instead of positions:

```python
# backend/src/services/madlib_service.py

system_prompt = """You are an educational content expert helping create interactive mad libs for children aged 5-10.

Your task is to analyze a story and identify 10-20 words that would make good educational blanks.

IMPORTANT: Do NOT try to count word positions. Instead, provide context around each word.

Respond with a JSON array in this format:
[
    {
        "original_word": "brave",
        "blank_type": "adjective",
        "context_before": "there lived a",
        "context_after": "knight who",
        "hint": "a word describing courage",
        "reference_word": null
    },
    {
        "original_word": "castle",
        "blank_type": "rhyme",
        "context_before": "approached the tall",
        "context_after": "on the hill",
        "hint": "rhymes with 'hassle'",
        "reference_word": "hassle"
    }
]

Guidelines:
- context_before: 2-5 words IMMEDIATELY before the target word
- context_after: 2-5 words IMMEDIATELY after the target word
- The context must be EXACT quotes from the story
- Do NOT include position numbers
"""
```

### 5.4 Step 3: Context Matching Algorithm

Create a post-processor that finds exact word positions using context:

```python
# backend/src/utils/context_matcher.py

from typing import List, Optional, TypedDict
from .tokenizer import WordToken, tokenize_story

class VerifiedBlank(TypedDict):
    word_index: int          # Verified word index in token list
    char_start: int          # Character start position
    char_end: int            # Character end position
    original_word: str
    blank_type: str
    context_before: str
    context_after: str
    hint: Optional[str]
    reference_word: Optional[str]
    reference_word_index: Optional[int]
    confidence: float        # Match confidence (0-1)

def find_word_in_context(
    story_text: str,
    tokens: List[WordToken],
    original_word: str,
    context_before: str,
    context_after: str,
) -> Optional[VerifiedBlank]:
    """
    Find the exact position of a word using surrounding context.

    Algorithm:
    1. Build search pattern: "{context_before} {word} {context_after}"
    2. Search for pattern in story text
    3. If found, map to token index
    4. Verify the token at that position matches the word

    Returns:
        VerifiedBlank with exact positions, or None if not found
    """
    # Normalize whitespace in contexts
    context_before = ' '.join(context_before.split())
    context_after = ' '.join(context_after.split())

    # Build search pattern (case-insensitive)
    pattern = f"{context_before} {original_word} {context_after}".lower()
    story_lower = story_text.lower()

    # Find pattern in story
    match_start = story_lower.find(pattern)
    if match_start == -1:
        # Try with just context_before + word
        pattern = f"{context_before} {original_word}".lower()
        match_start = story_lower.find(pattern)
        if match_start == -1:
            return None

    # Calculate where the word starts within the match
    word_offset = len(context_before) + 1  # +1 for space
    word_start = match_start + word_offset
    word_end = word_start + len(original_word)

    # Find which token this corresponds to
    for token in tokens:
        if token["start"] == word_start or (
            token["start"] <= word_start < token["end"]
        ):
            # Verify the word matches
            if token["word"].lower() == original_word.lower():
                return {
                    "word_index": token["index"],
                    "char_start": token["start"],
                    "char_end": token["end"],
                    "original_word": token["word"],  # Use actual case from story
                    "blank_type": "",  # Set by caller
                    "context_before": context_before,
                    "context_after": context_after,
                    "hint": None,
                    "reference_word": None,
                    "reference_word_index": None,
                    "confidence": 1.0,
                }

    return None


def process_ai_suggestions(
    story_text: str,
    ai_suggestions: List[dict],
) -> List[VerifiedBlank]:
    """
    Process AI suggestions and verify each one's position.

    Returns:
        List of verified blanks with exact positions
    """
    tokens = tokenize_story(story_text)
    verified = []

    for suggestion in ai_suggestions:
        result = find_word_in_context(
            story_text=story_text,
            tokens=tokens,
            original_word=suggestion["original_word"],
            context_before=suggestion.get("context_before", ""),
            context_after=suggestion.get("context_after", ""),
        )

        if result:
            result["blank_type"] = suggestion["blank_type"]
            result["hint"] = suggestion.get("hint")
            result["reference_word"] = suggestion.get("reference_word")

            # If there's a reference word, find its position too
            if result["reference_word"]:
                for token in tokens:
                    if token["word"].lower() == result["reference_word"].lower():
                        result["reference_word_index"] = token["index"]
                        break

            verified.append(result)

    return verified
```

### 5.5 Step 4: Updated BlankSuggestion Schema

```python
# backend/src/schemas/madlib.py

class BlankSuggestion(BaseModel):
    """A verified blank position from story analysis."""

    # Verified position fields
    word_index: int = Field(..., description="Word index in tokenized story")
    char_start: int = Field(..., description="Character start position")
    char_end: int = Field(..., description="Character end position")

    # Word info
    original_word: str = Field(..., description="The word to replace")
    blank_type: str = Field(..., description="Type of blank")

    # Context (for display)
    context_before: str = Field(default="", description="Text before the blank")
    context_after: str = Field(default="", description="Text after the blank")

    # Educational content
    hint: Optional[str] = Field(None, description="Hint for Libbers")
    reference_word: Optional[str] = Field(None, description="Reference word for relational blanks")
    reference_word_index: Optional[int] = Field(None, description="Word index of reference word")

    # Verification
    confidence: float = Field(default=1.0, description="Match confidence (0-1)")
```

### 5.6 Step 5: Updated Frontend Type

```typescript
// shared/types/blank.ts

export interface BlankSuggestion {
  // Unique identifier (use word_index since each word is unique)
  id: string;  // Generate as `blank-${wordIndex}`

  // Verified positions
  wordIndex: number;    // Which word in the tokenized list
  charStart: number;    // Character start position in story text
  charEnd: number;      // Character end position in story text

  // Word info
  originalWord: string;
  blankType: string;

  // Context (for display in selection list)
  contextBefore: string;
  contextAfter: string;

  // Educational content
  hint?: string;
  referenceWord?: string;
  referenceWordIndex?: number;

  // Verification metadata
  confidence: number;
}
```

### 5.7 Step 6: Updated LibberStylePreview Component

```typescript
// frontend/src/components/story/LibberStylePreview.tsx

const processedContent = useMemo(() => {
  if (!storyText || suggestions.length === 0) {
    return [{ type: 'text' as const, content: storyText }];
  }

  // Sort by char_start (verified position)
  const sortedSuggestions = [...suggestions].sort(
    (a, b) => a.charStart - b.charStart
  );

  const result: Array<...> = [];
  let lastIndex = 0;

  for (const suggestion of sortedSuggestions) {
    // Use verified character positions
    if (suggestion.charStart > lastIndex) {
      const textBefore = storyText.slice(lastIndex, suggestion.charStart);
      if (textBefore) {
        result.push({ type: 'text', content: textBefore });
      }
    }

    const isSelected = selectedIds.has(suggestion.id);

    if (isSelected) {
      // REPLACE the word with a blank (not add alongside)
      result.push({
        type: 'blank',
        wordType: suggestion.blankType,
        originalWord: suggestion.originalWord,
      });
    } else {
      // Show highlighted suggestion (word still visible)
      result.push({
        type: 'suggestion',
        originalWord: suggestion.originalWord,
        wordType: suggestion.blankType,
      });
    }

    // Move past this word using verified end position
    lastIndex = suggestion.charEnd;
  }

  // Add remaining text
  if (lastIndex < storyText.length) {
    result.push({ type: 'text', content: storyText.slice(lastIndex) });
  }

  return result;
}, [storyText, suggestions, selectedIds]);
```

### 5.8 Step 7: Updated Store (Use ID Instead of Position)

```typescript
// frontend/src/store/madlibStore.ts

toggleBlankSelection: (blank) =>
  set((state) => {
    // Use unique ID instead of position
    const isSelected = state.selectedBlanks.some((b) => b.id === blank.id);

    if (isSelected) {
      return {
        selectedBlanks: state.selectedBlanks.filter((b) => b.id !== blank.id),
      };
    } else {
      return {
        selectedBlanks: [...state.selectedBlanks, blank],
      };
    }
  }),
```

---

## 6. Implementation Plan

### Phase 1: Backend Changes

1. **Create tokenizer utility** (`backend/src/utils/tokenizer.py`)
   - Implement `tokenize_story()` function
   - Add unit tests

2. **Create context matcher** (`backend/src/utils/context_matcher.py`)
   - Implement `find_word_in_context()`
   - Implement `process_ai_suggestions()`
   - Add unit tests with edge cases

3. **Update AI prompt** (`backend/src/services/madlib_service.py`)
   - Remove position requirement
   - Add context-based output format
   - Add post-processing step

4. **Update schema** (`backend/src/schemas/madlib.py`)
   - Add verified position fields
   - Keep backward compatibility for now

### Phase 2: Frontend Changes

5. **Update shared types** (`shared/types/blank.ts`)
   - Add new fields to BlankSuggestion
   - Add unique ID generation

6. **Update LibberStylePreview** (`frontend/src/components/story/LibberStylePreview.tsx`)
   - Use `charStart`/`charEnd` instead of `position`
   - Properly replace words with blanks

7. **Update store** (`frontend/src/store/madlibStore.ts`)
   - Use `id` instead of `position` for selection

8. **Update BlankSuggestionList** (`frontend/src/components/story/BlankSuggestionList.tsx`)
   - Use `id` for selection checks
   - Display verified position info

### Phase 3: Testing & Validation

9. **Add integration tests**
   - Test full flow: story → analysis → verified blanks → render
   - Test edge cases: duplicates, punctuation, special characters

10. **Add manual test cases**
    - Various story lengths
    - Stories with repeated words
    - Stories with contractions and possessives

---

## 7. Data Flow Diagrams

### 7.1 Current (Broken) Flow

```
Story: "The brave knight fought the dragon."

                    ┌─────────────────────────────┐
                    │         AI Analysis         │
                    │                             │
                    │  position: 2 (GUESS)        │
                    │  original_word: "brave"     │
                    └──────────────┬──────────────┘
                                   │
                                   ▼
                    ┌─────────────────────────────┐
                    │         Frontend            │
                    │                             │
                    │  storyText.slice(2, 7)      │
                    │  = "e bra"  ❌ WRONG        │
                    └─────────────────────────────┘
```

### 7.2 Proposed (Fixed) Flow

```
Story: "The brave knight fought the dragon."

┌─────────────────────────────────────────────────────────────────────────────┐
│                              BACKEND                                        │
│                                                                             │
│  ┌─────────────────┐   ┌─────────────────┐   ┌─────────────────────────┐   │
│  │   Tokenizer     │   │   AI Analysis   │   │   Context Matcher       │   │
│  │                 │   │                 │   │                         │   │
│  │  [{             │   │  original_word: │   │  Input:                 │   │
│  │    index: 0,    │   │    "brave"      │   │    word: "brave"        │   │
│  │    word: "The", │   │                 │   │    context: "The brave" │   │
│  │    start: 0,    │   │  context_before:│   │                         │   │
│  │    end: 3       │   │    "The"        │   │  Output:                │   │
│  │  },             │   │                 │   │    word_index: 1        │   │
│  │  {              │   │  context_after: │   │    char_start: 4        │   │
│  │    index: 1,    │   │    "knight"     │   │    char_end: 9          │   │
│  │    word:"brave",│   │                 │   │    confidence: 1.0      │   │
│  │    start: 4,    │   │                 │   │                         │   │
│  │    end: 9       │   │                 │   │                         │   │
│  │  },             │   │                 │   │                         │   │
│  │  ...]           │   │                 │   │                         │   │
│  └────────┬────────┘   └────────┬────────┘   └────────────┬────────────┘   │
│           │                     │                         │                 │
│           └──────────┬──────────┴─────────────────────────┘                 │
│                      │                                                      │
│                      ▼                                                      │
│           ┌─────────────────────────────────────────────────┐              │
│           │              Verified BlankSuggestion           │              │
│           │                                                 │              │
│           │  id: "blank-1"                                  │              │
│           │  word_index: 1                                  │              │
│           │  char_start: 4                                  │              │
│           │  char_end: 9                                    │              │
│           │  original_word: "brave"                         │              │
│           │  blank_type: "adjective"                        │              │
│           │  confidence: 1.0                                │              │
│           └─────────────────────────────────────────────────┘              │
└─────────────────────────────────────────────────────────────────────────────┘
                                   │
                                   ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                              FRONTEND                                       │
│                                                                             │
│  ┌─────────────────────────────────────────────────────────┐              │
│  │              LibberStylePreview                         │              │
│  │                                                         │              │
│  │  storyText.slice(0, 4) = "The "      ✅ CORRECT        │              │
│  │  [BLANK: adjective]                   ✅ REPLACES WORD │              │
│  │  storyText.slice(9, ...) = " knight..."  ✅ CORRECT    │              │
│  │                                                         │              │
│  │  Rendered: "The _______ knight fought the dragon."     │              │
│  │                (adjective)                              │              │
│  └─────────────────────────────────────────────────────────┘              │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## Summary

### What's Broken
- AI provides word INDEX, frontend expects CHARACTER OFFSET
- LLMs cannot reliably count positions
- No verification that AI suggestions are correct
- Selection uses position as ID (duplicates cause issues)

### The Fix
1. Pre-tokenize story into word list with character positions
2. AI returns context (not positions)
3. Context matching algorithm finds verified positions
4. Each blank has unique ID and verified char_start/char_end
5. Frontend uses verified positions for correct slicing

### Benefits
- ✅ Reliable word replacement
- ✅ Individual blank selection works correctly
- ✅ Words are REPLACED not duplicated
- ✅ Robust to AI hallucination
- ✅ Unique IDs prevent selection bugs
