# Uncle Mad Libs - End-to-End Workflow

## Overview

This document describes the complete user journey for both **Uncle Mats** (adult storytellers) and **Libbers** (children who fill in blanks). The workflow is designed to be educational, collaborative, and fun.

---

## Mermaid Workflow Diagram

```mermaid
flowchart TD
    subgraph Setup["Setup Phase"]
        UM1[/"**Uncle Mat: Create Group**
        UI: Groups page → Create Group button
        Form: Group name, description
        Timeline: N/A (pre-story)"/]:::unclemat

        UM2[/"**Uncle Mat: Invite Libbers**
        UI: Group Details → Invite button
        Form: Email or username
        Timeline: N/A"/]:::unclemat

        LB1[("**Libber: Accept Invitation**
        UI: Notifications bell → Accept
        Result: Joins group
        Timeline: N/A")]:::libber
    end

    subgraph StoryCreation["Story Creation Phase"]
        UM3[/"**Uncle Mat: Start Story**
        UI: Dashboard → Create Story
        OR: Draft Stories → Resume
        Timeline UM: 'Story Created' node appears"/]:::unclemat

        UM4[/"**Uncle Mat: Chat with AI**
        UI: Chat tab - conversational
        Actions: Describe story, iterate
        AI extracts: title, characters, plot
        Timeline UM: Updates 'Story Created'"/]:::unclemat

        UM5[/"**Uncle Mat: Review Elements**
        UI: Review tab - form fields
        Edit: Characters, setting, plot, moral
        Timeline UM: Still on 'Story Created'"/]:::unclemat

        UM6[/"**Uncle Mat: Preview Story**
        UI: Preview tab - read-only view
        Actions: Save Draft or Finalize
        Timeline UM: Still on 'Story Created'"/]:::unclemat

        UM7{{"**Decision: Save or Finalize?**"}}:::decision

        UM7a[/"**Save as Draft**
        Returns to Draft Stories list
        Can resume later"/]:::unclemat

        UM7b[/"**Uncle Mat: Finalize Story**
        UI: Edit Story page
        Status changes: DRAFT → FINALIZED
        Timeline UM: 'Story Finalized' node"/]:::unclemat
    end

    subgraph Madlibization["Madlibization Phase"]
        UM8[/"**Uncle Mat: Start Madlibize**
        UI: Draft Stories → Madlibize button
        OR: Edit Story → Madlibize
        Prerequisite: Story must be FINALIZED
        Timeline UM: Enters 'Madlibization' phase"/]:::unclemat

        UM8a{{"**Has Group Assigned?**"}}:::decision

        UM8b[/"**Select Group**
        UI: Dropdown in Madlibize page
        Required before proceeding"/]:::unclemat

        UM9[/"**Uncle Mat: AI Analysis**
        UI: Analyze tab → 'Analyze with AI' button
        AI suggests: word positions, types
        Shows: traditional + relational blanks
        Timeline UM: 'AI Analysis' substep"/]:::unclemat

        UM10[/"**Uncle Mat: Select Blanks**
        UI: Selection tab - checkboxes
        Min 3 blanks required
        Preview shows selected blanks
        Timeline UM: 'Blanks Selected' substep"/]:::unclemat

        UM11[/"**Uncle Mat: Edit Blanks**
        UI: Edit tab - form per blank
        Customize: hints, word types
        Save changes
        Timeline UM: 'Blanks Configured'"/]:::unclemat

        UM12[/"**Uncle Mat: Submit Mad Lib**
        UI: Submit button in Edit tab
        Status: FINALIZED → MADLIBIZED
        Timeline UM: 'Madlibized' node complete
        Timeline LB: Story becomes visible"/]:::unclemat
    end

    subgraph Activation["Story Activation Phase"]
        UM13[/"**Uncle Mat: Activate Story**
        UI: Dashboard → Timeline → Activate
        OR: Stories list → Activate button
        Only ONE active story per group
        Timeline UM: 'Activated' node (glowing)
        Timeline LB: 'Ready to Play' appears"/]:::unclemat

        LB2(("**Libber: Sees Active Session**
        UI: Dashboard shows big 'Start' button
        Notification: Push/email sent
        Timeline LB: 'Session Available' (pulsing)")):::libber
    end

    subgraph LearningSession["Learning Session Phase"]
        LB3(("**Libber: Start Session**
        UI: Dashboard → Start Learning
        OR: Notification click
        Timeline LB: 'Filling Blanks' (in progress)")):::libber

        LB4(("**Libber: Fill Blanks**
        UI: Interactive blank-by-blank
        Input: Voice or keyboard
        Hints: Word type, context
        Progress: X of Y blanks filled")):::libber

        LB4a{{"**Input Method**"}}:::decision

        LB4b(("**Voice Input**
        UI: Microphone button
        Speech-to-text conversion
        Visual feedback on recognition")):::libber

        LB4c(("**Keyboard Input**
        UI: Text field with suggestions
        Auto-complete for young users")):::libber

        LB5(("**Libber: Complete Session**
        All blanks filled
        Timeline LB: 'Session Complete' node
        Timeline UM: 'Submissions Ready' indicator")):::libber
    end

    subgraph Review["Review & Feedback Phase"]
        UM14[/"**Uncle Mat: Review Submissions**
        UI: Dashboard → Review badge
        OR: Submissions page
        See all submitted words
        Timeline UM: 'Reviewing Submissions'"/]:::unclemat

        UM15[/"**Uncle Mat: Approve/Reject Words**
        UI: Per-word approve/reject buttons
        Optional: Provide feedback per word
        Can suggest alternatives
        Timeline UM: 'Words Approved'"/]:::unclemat

        UM16{{"**All Words Approved?**"}}:::decision

        UM16a[/"**Request Re-submission**
        Rejected words sent back
        Libber notified to try again"/]:::unclemat

        LB6(("**Libber: Fix Rejected Words**
        UI: Session shows rejected blanks
        Feedback visible from Uncle Mat
        Re-submit corrected words")):::libber
    end

    subgraph ContentGeneration["Content Generation Phase"]
        UM17[/"**Uncle Mat: Generate Content**
        UI: Story page → Generate button
        Options: Video, Images, Audio
        Timeline UM: 'Generating Content' (loading)"/]:::unclemat

        UM17a{{"**Content Type**"}}:::decision

        UM17b[/"**Generate Video**
        AI: Runway Gen-3
        Duration: ~3-5 minutes
        Background task"/]:::unclemat

        UM17c[/"**Generate Images**
        AI: DALL-E 3
        Per-scene illustrations
        Faster than video"/]:::unclemat

        UM17d[/"**Generate Narration**
        AI: ElevenLabs TTS
        Voice narrates story
        Can customize voice"/]:::unclemat

        UM18[/"**Content Ready**
        UI: Preview available
        Timeline UM: 'Content Generated' node
        Timeline LB: 'Video/Content Ready' appears"/]:::unclemat

        LB7(("**Libber: Watch Video**
        UI: Dashboard → My Videos
        Full-screen playback
        Contribution highlights shown
        Timeline LB: 'Watched Video' node")):::libber
    end

    subgraph Storybook["Storybook Assembly Phase"]
        UM19[/"**Uncle Mat: Assemble Storybook**
        UI: Story → Assemble Storybook
        Combine: Story + Images + Video
        Add: Title page, credits
        Timeline UM: 'Assembling Storybook'"/]:::unclemat

        UM20[/"**Uncle Mat: Edit Storybook**
        UI: Timeline editor
        Arrange: Page order, transitions
        Add: Audio narration per page"/]:::unclemat

        UM21[/"**Uncle Mat: Publish Storybook**
        UI: Publish button
        Generates: Shareable link/PDF
        Timeline UM: 'Published' (final node)
        Timeline LB: 'Storybook Ready' notification"/]:::unclemat

        LB8(("**Libber: View Storybook**
        UI: My Storybooks gallery
        Interactive page-turner
        Can replay audio
        Timeline LB: 'Viewed Storybook' (complete)")):::libber
    end

    %% Connections
    UM1 --> UM2
    UM2 --> LB1
    LB1 --> UM3
    UM1 --> UM3

    UM3 --> UM4
    UM4 --> UM5
    UM5 --> UM6
    UM6 --> UM7
    UM7 -->|"Save Draft"| UM7a
    UM7 -->|"Continue"| UM7b
    UM7a -.->|"Resume later"| UM3

    UM7b --> UM8
    UM8 --> UM8a
    UM8a -->|"No"| UM8b
    UM8a -->|"Yes"| UM9
    UM8b --> UM9
    UM9 --> UM10
    UM10 --> UM11
    UM11 --> UM12

    UM12 --> UM13
    UM13 --> LB2

    LB2 --> LB3
    LB3 --> LB4
    LB4 --> LB4a
    LB4a -->|"Voice"| LB4b
    LB4a -->|"Keyboard"| LB4c
    LB4b --> LB5
    LB4c --> LB5

    LB5 --> UM14
    UM14 --> UM15
    UM15 --> UM16
    UM16 -->|"No"| UM16a
    UM16a --> LB6
    LB6 --> UM14
    UM16 -->|"Yes"| UM17

    UM17 --> UM17a
    UM17a --> UM17b
    UM17a --> UM17c
    UM17a --> UM17d
    UM17b --> UM18
    UM17c --> UM18
    UM17d --> UM18

    UM18 --> LB7
    UM18 --> UM19
    UM19 --> UM20
    UM20 --> UM21
    UM21 --> LB8

    %% Styling
    classDef unclemat fill:#4299E1,stroke:#2B6CB0,color:#fff,stroke-width:2px
    classDef libber fill:#9F7AEA,stroke:#6B46C1,color:#fff,stroke-width:2px
    classDef decision fill:#F6E05E,stroke:#D69E2E,color:#744210,stroke-width:2px
```

---

## Detailed Step-by-Step Workflow

### Phase 1: Setup

| Step | Actor | UI Location | Action | Timeline Update |
|------|-------|-------------|--------|-----------------|
| 1.1 | Uncle Mat | Groups page | Create a new group with name and description | N/A (pre-story) |
| 1.2 | Uncle Mat | Group Details | Send invitation to Libber (email or username) | N/A |
| 1.3 | Libber | Notifications | Accept group invitation | N/A |

**Alternative Paths:**
- Uncle Mat can skip group creation if already in a group
- Multiple Libbers can be invited to same group

---

### Phase 2: Story Creation

| Step | Actor | UI Location | Action | Uncle Mat Timeline | Libber Timeline |
|------|-------|-------------|--------|-------------------|-----------------|
| 2.1 | Uncle Mat | Dashboard | Click "Create Story" or resume from Drafts | "Story Created" appears | Not visible yet |
| 2.2 | Uncle Mat | Chat Tab | Converse with AI about story ideas | Updates "Story Created" | Not visible |
| 2.3 | Uncle Mat | Review Tab | Edit extracted story elements (characters, plot, etc.) | Same | Not visible |
| 2.4 | Uncle Mat | Preview Tab | Read final story, choose Save Draft or Continue | Same | Not visible |
| 2.5 | Uncle Mat | Edit Story | Finalize story (locks content editing) | "Story Finalized" node | Not visible |

**Alternative Paths:**
- **Save as Draft**: Story saved, can resume later from Draft Stories
- **Direct Finalize**: If story is complete, can finalize immediately

**UI Details - Chat Tab:**
- Full-screen chat interface
- AI suggests story elements as you describe
- "Review Story" button appears when AI detects complete story
- Auto-extracts: title, characters, setting, plot, moral

---

### Phase 3: Madlibization

| Step | Actor | UI Location | Action | Uncle Mat Timeline | Libber Timeline |
|------|-------|-------------|--------|-------------------|-----------------|
| 3.1 | Uncle Mat | Draft Stories or Edit Story | Click "Madlibize" button | Enters Madlibization phase | Not visible |
| 3.2 | Uncle Mat | Madlibize Page | Select group (if not assigned) | Same | Not visible |
| 3.3 | Uncle Mat | Analyze Tab | Click "Analyze with AI" - AI suggests blanks | "AI Analysis" substep | Not visible |
| 3.4 | Uncle Mat | Selection Tab | Check blanks to include (min 3) | "Blanks Selected" substep | Not visible |
| 3.5 | Uncle Mat | Edit Tab | Customize each blank (hints, word type) | "Blanks Configured" | Not visible |
| 3.6 | Uncle Mat | Edit Tab | Click "Submit Mad Lib" | "Madlibized" complete | Story now visible (inactive) |

**Alternative Paths:**
- **Skip AI Analysis**: Manually select words to blank out
- **Re-analyze**: Run AI analysis again with different parameters

**UI Details - Selection Tab:**
- Two-column layout: suggestions list + story preview
- Checkboxes for each suggested blank
- Color-coded by word type (noun=blue, verb=green, etc.)
- Counter shows "X blanks selected"

---

### Phase 4: Story Activation

| Step | Actor | UI Location | Action | Uncle Mat Timeline | Libber Timeline |
|------|-------|-------------|--------|-------------------|-----------------|
| 4.1 | Uncle Mat | Dashboard Timeline or Stories | Click "Activate" on madlibized story | "Activated" node (glowing) | "Ready to Play" appears |
| 4.2 | System | - | Sends notification to Libbers | Same | Push/email notification |
| 4.3 | Libber | Dashboard | Sees big "Start Learning" button | Same | "Session Available" (pulsing) |

**Important Rules:**
- Only ONE story can be active per group at a time
- Activating a new story deactivates the previous one
- Libbers can only fill blanks on the ACTIVE story

---

### Phase 5: Learning Session

| Step | Actor | UI Location | Action | Uncle Mat Timeline | Libber Timeline |
|------|-------|-------------|--------|-------------------|-----------------|
| 5.1 | Libber | Dashboard | Click "Start Learning" button | Shows "In Progress" indicator | "Filling Blanks" (in progress) |
| 5.2 | Libber | Learning Session | Fill each blank one-by-one | Same | Progress updates |
| 5.3 | Libber | Learning Session | Submit all words when complete | "Submissions Ready" badge | "Session Complete" node |

**Input Methods:**
| Method | UI Element | Best For |
|--------|-----------|----------|
| Voice | Microphone button | Young children (5-7) |
| Keyboard | Text field with autocomplete | Older children (8-10) |
| Suggestions | Clickable word chips | Quick selection |

**UI Details - Learning Session:**
- One blank at a time (focused experience)
- Large touch targets (mobile-friendly)
- Progress bar: "3 of 12 blanks filled"
- Hint button shows word type + context
- Audio pronunciation for word type

---

### Phase 6: Review & Feedback

| Step | Actor | UI Location | Action | Uncle Mat Timeline | Libber Timeline |
|------|-------|-------------|--------|-------------------|-----------------|
| 6.1 | Uncle Mat | Dashboard or Submissions | Click review badge | "Reviewing Submissions" | Waiting |
| 6.2 | Uncle Mat | Submissions Page | Approve/reject each word | Same | Same |
| 6.3a | Uncle Mat | Submissions Page | All approved → Continue | "Words Approved" | "Approved" notification |
| 6.3b | Uncle Mat | Submissions Page | Some rejected → Request fix | Same | "Fix Required" notification |
| 6.4 | Libber | Learning Session | Re-submit rejected words | Same | Back to "Filling Blanks" |

**UI Details - Review Page:**
- Table: Blank # | Word Type | Submitted Word | Actions
- Approve button (green checkmark)
- Reject button (red X) + feedback text field
- Bulk approve option

---

### Phase 7: Content Generation

| Step | Actor | UI Location | Action | Uncle Mat Timeline | Libber Timeline |
|------|-------|-------------|--------|-------------------|-----------------|
| 7.1 | Uncle Mat | Story Page | Click "Generate Content" | "Generating Content" (loading) | Waiting |
| 7.2 | System | Background | AI generates video/images/audio | Progress indicator | Same |
| 7.3 | Uncle Mat | Story Page | Preview generated content | "Content Generated" node | "Content Ready" notification |
| 7.4 | Libber | My Videos | Watch the video with their words | Same | "Watched Video" node |

**Content Options:**
| Type | AI Service | Time | Output |
|------|-----------|------|--------|
| Video | Runway Gen-3 | 3-5 min | MP4 video |
| Images | DALL-E 3 | 30 sec | Scene illustrations |
| Narration | ElevenLabs | 15 sec | Audio MP3 |

---

### Phase 8: Storybook Assembly

| Step | Actor | UI Location | Action | Uncle Mat Timeline | Libber Timeline |
|------|-------|-------------|--------|-------------------|-----------------|
| 8.1 | Uncle Mat | Story Page | Click "Assemble Storybook" | "Assembling Storybook" | Waiting |
| 8.2 | Uncle Mat | Storybook Editor | Arrange pages, add narration | Same | Same |
| 8.3 | Uncle Mat | Storybook Editor | Click "Publish" | "Published" (final) | "Storybook Ready" notification |
| 8.4 | Libber | My Storybooks | View and interact with storybook | Same | "Viewed Storybook" (complete) |

**UI Details - Storybook Editor:**
- Drag-and-drop page arrangement
- Per-page audio assignment
- Transition effects selection
- Preview mode (flip-through)
- Export: PDF or shareable link

---

## Timeline Visualization

### Uncle Mat Timeline
```
[Story Created] → [Finalized] → [Madlibized] → [Activated] → [Submissions Ready] → [Reviewing] → [Approved] → [Generating] → [Content Ready] → [Assembling] → [Published]
     ●               ●              ●             ●◐              ●                  ●◐           ●            ●◐              ●              ●◐            ●
```

### Libber Timeline (Simplified)
```
[Uncle Mat's Turn] → [Ready to Play] → [Filling Blanks] → [Waiting for Review] → [Content Ready] → [Storybook Ready]
      ●(gray)              ●◐                ●◐                   ●                    ●                  ●
```

**Legend:**
- ● Solid = Complete
- ◐ Half = In Progress
- ○ Empty = Future
- Gray = Other user's step (collapsed)

---

## Current Implementation Status

| Phase | Status | Notes |
|-------|--------|-------|
| Setup (Groups) | ✅ Complete | Group CRUD, invitations working |
| Story Creation | ✅ Complete | Chat, review, finalize working |
| Madlibization | ⚠️ Partial | Group selection added, needs testing |
| Activation | ✅ Complete | Active story per group working |
| Learning Session | 🚧 In Progress | Basic flow, needs voice input |
| Review | 🚧 In Progress | Basic approval, needs feedback |
| Content Generation | 📋 Planned | Integration pending |
| Storybook Assembly | 📋 Planned | UI pending |

---

## Key Business Rules

1. **One Active Story Per Group**: Only one story can be active at a time. Activating a new story deactivates the current one.

2. **Story Must Have Group for Madlibization**: Stories need a group assigned before Libbers can access them.

3. **Minimum 3 Blanks**: A mad lib must have at least 3 blanks to be valid.

4. **Sequential Workflow**: Each phase must complete before the next begins (except content generation options which are parallel).

5. **Libber Age-Appropriate UI**: All Libber-facing UI uses large touch targets, minimal text, and audio support.
