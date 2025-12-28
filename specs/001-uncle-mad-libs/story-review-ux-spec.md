# Story Review/Preview UX Specification

## Overview

This document specifies the redesigned Story Review/Preview experience that combines the current "Review" and "Preview" tabs into a single, intuitive screen with metadata management and live story preview.

---

## Screen Layout

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  Create a Story                                              [Save Draft]   │
├─────────────────────────────────────────────────────────────────────────────┤
│  [1. Chat with AI]  [2. Review & Finalize]                                  │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  ┌──────────────────────────┐  ┌──────────────────────────────────────────┐ │
│  │  METADATA SECTION        │  │  STORY PREVIEW                           │ │
│  │                          │  │                                          │ │
│  │  ┌────────────────────┐  │  │  ┌────────────────────────────────────┐  │ │
│  │  │ ▸ Characters   [✓] │  │  │  │  [Regenerate Story]                │  │ │
│  │  └────────────────────┘  │  │  │  (grayed until metadata saved)     │  │ │
│  │                          │  │  └────────────────────────────────────┘  │ │
│  │  ┌────────────────────┐  │  │                                          │ │
│  │  │ ▾ Setting      [○] │  │  │  ┌────────────────────────────────────┐  │ │
│  │  │  ┌──────────────┐  │  │  │  │                                    │  │ │
│  │  │  │ Time: ...    │  │  │  │  │  "The Magical Garden"              │  │ │
│  │  │  │ Place: ...   │  │  │  │  │                                    │  │ │
│  │  │  │ Atmosphere:  │  │  │  │  │  Once upon a time, in a land...   │  │ │
│  │  │  └──────────────┘  │  │  │  │                                    │  │ │
│  │  │  [🔧][💾][🔄][✓]  │  │  │  │  Luna the **brave** bunny lived    │  │ │
│  │  └────────────────────┘  │  │  │  in a **cozy** burrow beneath...   │  │ │
│  │                          │  │  │                                    │  │ │
│  │  ┌────────────────────┐  │  │  │  ...                               │  │ │
│  │  │ ▸ Plot         [○] │  │  │  │                                    │  │ │
│  │  └────────────────────┘  │  │  └────────────────────────────────────┘  │ │
│  │                          │  │                                          │ │
│  │  ┌────────────────────┐  │  │  ┌────────────────────────────────────┐  │ │
│  │  │ ▸ Moral        [○] │  │  │  │  [Finalize Story]                  │  │ │
│  │  └────────────────────┘  │  │  │  (appears when all accepted)       │  │ │
│  │                          │  │  └────────────────────────────────────┘  │ │
│  └──────────────────────────┘  └──────────────────────────────────────────┘ │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## Metadata Box Component

### States

| State | Border Color | Background | Icon | Description |
|-------|--------------|------------|------|-------------|
| `unopened` | Gray | Gray (light) | ▸ | Default collapsed state |
| `active` | Purple (dark) | Purple (light) | ▾ | Currently focused/expanded |
| `pending` | Purple (light) | Purple (very light) | ▾ | Expanded but not accepted |
| `editing` | Purple (dark) | White | ▾ | In edit mode |
| `accepted` | Green | Green (light) | ✓ | User accepted this section |

### Button Actions

| Button | Icon | Visibility | Action |
|--------|------|------------|--------|
| Edit | 🔧 (wrench) | Always (when expanded) | Enter edit mode |
| Save | 💾 (disk) | Only in edit mode | Save changes, exit edit mode, activate Regenerate |
| Cancel | ✕ | Only in edit mode | Discard changes, exit edit mode |
| AI Regenerate | 🔄 (refresh) | Always (when expanded) | AI regenerates this field, enters edit mode |
| Accept | ✓ (checkbox) | Not in edit mode | Mark as accepted (turns green) |

### Workflow per Metadata Box

```mermaid
stateDiagram-v2
    [*] --> Unopened
    Unopened --> Active: Click to expand
    Active --> Editing: Click Edit or AI Regenerate
    Active --> Accepted: Click Accept
    Editing --> Active: Click Save
    Editing --> Active: Click Cancel (discard)
    Accepted --> Active: Click to reopen
    Active --> Pending: Blur (click elsewhere)
    Pending --> Active: Click to focus
    Pending --> Accepted: Click Accept
```

---

## Story Preview Component

### Regenerate Story Button

**States:**
- `disabled` (gray): No metadata has unsaved changes
- `enabled` (purple): At least one metadata field was saved (indicates story needs regeneration)
- `loading`: AI is regenerating the story

**Behavior:**
- When clicked, calls AI with:
  - Current story text
  - All current metadata values
  - Prompt: "Update the story to reflect the changed metadata while preserving unchanged parts"
- On success: Story preview updates, button returns to `disabled`

### Finalize Story Button

**Visibility:**
- Hidden until ALL metadata boxes are in `accepted` state

**States:**
- `disabled` (gray): Regenerate button is still `enabled` (story hasn't been regenerated after changes)
- `enabled` (green): All metadata accepted AND Regenerate button is `disabled`

**Tooltip (when disabled):**
> "Story cannot be finalized until the story is regenerated with your changes"

---

## Auto-Save Behavior

### Trigger Points

1. **On Tab Change to Review**: Auto-save draft immediately
2. **Chat Session Persistence**: Save chat session to localStorage/backend when:
   - User navigates away
   - User closes browser
   - Every 30 seconds during active chat
3. **Metadata Changes**: Auto-save to backend every 5 seconds after last change

### Implementation

```typescript
// Auto-save on entering Review tab
useEffect(() => {
  if (activeTab === 1 && currentStory && !currentStory.id) {
    // Save as draft immediately
    createStory.mutate({
      ...currentStory,
      status: 'DRAFT'
    });
  }
}, [activeTab]);

// Chat persistence
useEffect(() => {
  const saveInterval = setInterval(() => {
    if (chatMessages.length > 0) {
      localStorage.setItem(`chat_session_${sessionId}`, JSON.stringify(chatMessages));
    }
  }, 30000);
  return () => clearInterval(saveInterval);
}, [chatMessages, sessionId]);
```

---

## Metadata Sections

### 1. Characters Box

```
┌─────────────────────────────────────────────────────────────┐
│ ▾ Characters                                        [○][✓] │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ Main Character                                      │   │
│  │ Name: [Luna                    ]                    │   │
│  │ Role: [Main Character ▾]                            │   │
│  │ Description: [A brave little bunny with...]         │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ Supporting Character                                │   │
│  │ Name: [Oliver                  ]                    │   │
│  │ Role: [Supporting ▾]                                │   │
│  │ Description: [A wise old owl who...]                │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  [+ Add Character]                                          │
│                                                             │
│  [🔧 Edit] [💾 Save] [🔄 AI Regen] [Cancel]                 │
└─────────────────────────────────────────────────────────────┘
```

### 2. Setting Box

```
┌─────────────────────────────────────────────────────────────┐
│ ▾ Setting                                           [○][✓] │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  Time:       [Once upon a time, long ago...           ]    │
│  Place:      [A magical forest filled with talking...]     │
│  Atmosphere: [Warm, cozy, and full of wonder...       ]    │
│                                                             │
│  [🔧 Edit] [💾 Save] [🔄 AI Regen] [Cancel]                 │
└─────────────────────────────────────────────────────────────┘
```

### 3. Plot Box

```
┌─────────────────────────────────────────────────────────────┐
│ ▾ Plot                                              [○][✓] │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  Beginning:                                                 │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ Luna discovers a mysterious map hidden in her       │   │
│  │ grandmother's attic...                              │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  Middle:                                                    │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ Luna and Oliver journey through the Whispering      │   │
│  │ Woods, facing challenges and making friends...      │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  End:                                                       │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ Luna finds the treasure was friendship all along... │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  [🔧 Edit] [💾 Save] [🔄 AI Regen] [Cancel]                 │
└─────────────────────────────────────────────────────────────┘
```

### 4. Moral Box

```
┌─────────────────────────────────────────────────────────────┐
│ ▾ Moral                                             [○][✓] │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  Lesson:                                                    │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ True treasure is the friends we make along the      │   │
│  │ way, and bravery means trying even when scared.     │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  [🔧 Edit] [💾 Save] [🔄 AI Regen] [Cancel]                 │
└─────────────────────────────────────────────────────────────┘
```

---

## Story Preview Formatting

The story preview should look like a formatted storybook page:

```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│              ┌──────────────────────────┐                  │
│              │   [Regenerate Story]     │                  │
│              │   (purple when active)   │                  │
│              └──────────────────────────┘                  │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │                                                     │   │
│  │         ✨ The Magical Garden ✨                    │   │
│  │                                                     │   │
│  │  ─────────────────────────────────────────────     │   │
│  │                                                     │   │
│  │  Once upon a time, in a land far, far away,        │   │
│  │  there lived a brave little bunny named Luna.      │   │
│  │                                                     │   │
│  │  Luna had soft white fur and the most curious      │   │
│  │  pink nose you ever did see. She lived in a        │   │
│  │  cozy burrow beneath an ancient oak tree in the    │   │
│  │  heart of the Whispering Woods.                    │   │
│  │                                                     │   │
│  │  One sunny morning, Luna discovered something      │   │
│  │  extraordinary hidden in her grandmother's         │   │
│  │  dusty old attic...                                │   │
│  │                                                     │   │
│  │  (story continues with proper paragraph breaks)    │   │
│  │                                                     │   │
│  │  ─────────────────────────────────────────────     │   │
│  │                                                     │   │
│  │  💫 The End 💫                                      │   │
│  │                                                     │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│              ┌──────────────────────────┐                  │
│              │   [Finalize Story]       │                  │
│              │   (green when ready)     │                  │
│              └──────────────────────────┘                  │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

---

## Blank Selection Screen Improvements

### Current Problem
- Blank highlighting shows in AI chat text, not just story
- Preview doesn't show what Libbers will actually see

### New Design

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  Madlibize Story                                                            │
├─────────────────────────────────────────────────────────────────────────────┤
│  [1. Analyze Story]  [2. Select Blanks]  [3. Edit & Submit]                 │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  ┌──────────────────────────┐  ┌──────────────────────────────────────────┐ │
│  │  SUGGESTED BLANKS        │  │  STORY PREVIEW (Libber View)             │ │
│  │                          │  │                                          │ │
│  │  ☑ "brave" (adjective)   │  │  Once upon a time, in a land far away,  │ │
│  │  ☐ "little" (adjective)  │  │  there lived a _______ bunny named      │ │
│  │  ☑ "Luna" (proper noun)  │  │                (adjective)               │ │
│  │  ☐ "soft" (adjective)    │  │  _______.                                │ │
│  │  ☑ "white" (color)       │  │  (name)                                  │ │
│  │  ☐ "curious" (adjective) │  │                                          │ │
│  │  ☑ "pink" (color)        │  │  _______ had _______ _______ fur and    │ │
│  │  ...                     │  │   (name)    (color)   (adj)              │ │
│  │                          │  │  the most _______ _______ nose you      │ │
│  │  Selected: 5 blanks      │  │          (adj)    (color)               │ │
│  │  Minimum: 3 blanks       │  │  ever did see.                          │ │
│  │                          │  │                                          │ │
│  │                          │  │  ...                                     │ │
│  └──────────────────────────┘  └──────────────────────────────────────────┘ │
│                                                                             │
│                         [Continue to Edit (5 blanks selected)]              │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Blank Display Format

When a word is selected as a blank, it transforms from:
```
there lived a brave bunny
```
to:
```
there lived a _______ bunny
               (adjective)
```

### Technical Fix: Blank Highlighting

```typescript
// BEFORE (buggy): Highlights anywhere in page
const highlightedText = fullText.replace(
  new RegExp(`\\b${word}\\b`, 'gi'),
  `<mark>${word}</mark>`
);

// AFTER (fixed): Only highlight within story text bounds
const highlightBlanksInStory = (storyText: string, blanks: Blank[]) => {
  let result = storyText;

  // Sort by position descending to avoid index shifting
  const sortedBlanks = [...blanks].sort((a, b) => b.position - a.position);

  for (const blank of sortedBlanks) {
    const before = result.slice(0, blank.position);
    const after = result.slice(blank.position + blank.originalWord.length);

    if (blank.isSelected) {
      // Show as actual blank
      result = `${before}<span class="blank">_______<span class="word-type">(${blank.wordType})</span></span>${after}`;
    } else {
      // Show highlighted word
      result = `${before}<mark class="suggestion">${blank.originalWord}</mark>${after}`;
    }
  }

  return result;
};
```

---

## Component Hierarchy

```
CreateStory/
├── StoryCreationSteps (progress indicator)
├── Tabs
│   ├── Tab 1: ChatInterface
│   │   └── (existing chat component)
│   │
│   └── Tab 2: StoryReviewPanel (NEW - replaces Review + Preview)
│       ├── MetadataSection
│       │   ├── MetadataBox (Characters)
│       │   ├── MetadataBox (Setting)
│       │   ├── MetadataBox (Plot)
│       │   └── MetadataBox (Moral)
│       │
│       └── StoryPreviewPanel
│           ├── RegenerateButton
│           ├── FormattedStoryView
│           └── FinalizeButton

MadlibizeStory/
├── Tabs
│   ├── Tab 1: AnalyzeStory
│   │
│   ├── Tab 2: BlankSelectionPanel (UPDATED)
│   │   ├── SuggestionList
│   │   │   └── BlankCheckbox[]
│   │   └── LibberStylePreview (NEW)
│   │       └── (story with actual blank formatting)
│   │
│   └── Tab 3: EditSubmitPanel
```

---

## State Management

```typescript
interface ReviewPanelState {
  // Metadata box states
  metadataStates: {
    characters: MetadataBoxState;
    setting: MetadataBoxState;
    plot: MetadataBoxState;
    moral: MetadataBoxState;
  };

  // Story regeneration
  needsRegeneration: boolean;
  isRegenerating: boolean;

  // Finalization
  allAccepted: boolean;
  canFinalize: boolean;
}

type MetadataBoxState =
  | 'unopened'
  | 'active'
  | 'pending'
  | 'editing'
  | 'accepted';

interface MetadataBoxProps {
  title: string;
  state: MetadataBoxState;
  content: any;
  onEdit: () => void;
  onSave: (newContent: any) => void;
  onCancel: () => void;
  onRegenerate: () => void;
  onAccept: () => void;
  onFocus: () => void;
}
```

---

## Implementation Priority

1. **Phase 1**: MetadataBox component with state management
2. **Phase 2**: Combined Review/Preview layout
3. **Phase 3**: Auto-save functionality
4. **Phase 4**: Regenerate story button with AI integration
5. **Phase 5**: Finalize flow with validation
6. **Phase 6**: Blank selection preview improvements
