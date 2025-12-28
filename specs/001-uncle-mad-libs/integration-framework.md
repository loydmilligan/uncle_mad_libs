# Integration Framework and UI Wireframe

This document stitches together the user stories into one end-to-end workflow. It defines the handoff artifacts between steps, the UI structure for each step, and the contracts expected between backend and frontend. It is intentionally UI-forward to make integration points visible and testable.

## Scope and Source Docs

Primary references:
- specs/001-uncle-mad-libs/spec.md
- specs/001-uncle-mad-libs/plan.md
- specs/001-uncle-mad-libs/data-model.md
- specs/001-uncle-mad-libs/contracts/README.md
- specs/001-uncle-mad-libs/contracts/stories-api.md

Missing contract files referenced in contracts/README.md (not found):
- contracts/auth-api.md
- contracts/groups-api.md
- contracts/sessions-api.md
- contracts/submissions-api.md
- contracts/storybooks-api.md
- contracts/notifications-api.md

Assumptions are noted where these contracts are absent.

---

## End-to-End Workflow (High-Level)

Roles:
- Uncle Mat (adult) creates, madlibizes, reviews, assembles.
- Libber (child) completes sessions, views videos and final storybook.

Core lifecycle:
1) Create Story (draft) -> Finalize Story
2) Madlibize Story -> Submit Mad Lib
3) Libber Session (3 blanks) -> Word Submissions
4) Video Generation -> Libber Video View
5) Uncle Mat Review -> Final Words
6) Assemble Storybook -> Publish
7) Libbers View Final Storybook

---

## Handoff Artifacts (What flows to the next step)

1) Story Draft
- Source: Create Story (US1)
- Data: story_text, story_elements, story_type, title, group_id
- Status: draft
- Output: story_id
- Next: Finalize Story

2) Finalized Story
- Source: Edit/Finalize Story (US1)
- Data: finalized story_text + story_elements
- Status: finalized
- Output: story_id
- Next: Madlibize Story (US2)

3) Mad Lib Draft
- Source: Madlibize flow (US2)
- Data: blanks[] (position, blank_type, hint, educational_content), story_id
- Status: draft
- Output: mad_lib_id
- Next: Submit Mad Lib

4) Submitted Mad Lib
- Source: Madlib submit (US2)
- Data: mad_lib_id, blanks[], notifications
- Status: submitted
- Output: blank_ids assigned to Libbers
- Next: Libber Sessions (US3)

5) Learning Session
- Source: Session creation (US3)
- Data: session_id, 3 blanks, activities
- Status: in_progress
- Output: word submissions for each blank
- Next: Video Generation (US4)

6) Word Submissions + Videos
- Source: Submissions (US3) + video pipeline (US4)
- Data: submissions per blank, video per submission
- Output: submission_id, video_id
- Next: Review + Feedback (US5)

7) Final Word Selection
- Source: Review and selection (US5)
- Data: final word per blank (or combined custom word)
- Output: completed story text, video set
- Next: Storybook assembly (US6)

8) Storybook
- Source: Assembly (US6)
- Data: timeline (video/image segments), narration audio
- Status: published
- Output: storybook_id
- Next: Libber final view (US7)

---

## UI Wireframe (Text Prototype)

### Uncle Mat Flow (Top-Level Navigation)

[Dashboard]
- Draft Stories
- Finalized Stories
- Mad Libs In Progress
- Submissions To Review
- Storybooks

---

### 1) Create Story (US1)

Screen: Create Story
- Left pane: AI chat
- Right pane: Story Elements editor
- Bottom/side: Story preview
- CTA: Save Draft, Finalize Story

ASCII wireframe:

+-----------------------------------------------------------+
| Header: Create Story   [Help]  [Group Select]             |
+-----------------------------------------------------------+
| Tabs: Chat | Review | Preview                             |
+-----------------------------------------------------------+
| Chat Tab                                                  |
| +-------------------+  +-------------------------------+  |
| | AI Chat           |  | Story Elements (form)         |  |
| | - prompt threads  |  | - Characters                  |  |
| | - suggestions     |  | - Setting                     |  |
| |                   |  | - Plot (B/M/E)                |  |
| |                   |  | - Moral, Style, Themes        |  |
| +-------------------+  +-------------------------------+  |
| [Save Draft] [Finalize Story]                             |
+-----------------------------------------------------------+

Key handoff:
- Finalize uses story_id and updates status to finalized.

---

### 2) Madlibize Story (US2)

Screen: Madlibize Story
- Step 1: Analyze story (AI suggests blanks)
- Step 2: Select/approve blanks
- Step 3: Edit blanks + educational content
- CTA: Save Blanks, Submit to Libbers

ASCII wireframe:

+-----------------------------------------------------------+
| Header: Madlibize Story   [Story Title]                   |
+-----------------------------------------------------------+
| Tabs: Analyze | Select | Edit | Preview                   |
+-----------------------------------------------------------+
| Analyze Tab                                                |
| [Analyze Story] -> list of suggestions with rationale     |
+-----------------------------------------------------------+
| Select Tab                                                 |
| Story with highlights + suggestion list (approve/reject)  |
+-----------------------------------------------------------+
| Edit Tab                                                   |
| Blank editor (type, hint, examples, minigame data)        |
| [Save Blanks] [Submit to Libbers]                         |
+-----------------------------------------------------------+

Key handoff:
- Submit triggers notifications and creates first Libber sessions.

---

### 3) Libber Learning Session (US3)

Screen: Learning Session
- 3 blanks per session
- For each blank: explanation + mini-game + word input
- Audio narration always visible
- CTA: Submit word, Next blank, Finish session

ASCII wireframe:

+-----------------------------------------------------------+
| Header: Your Word Quest   [Audio On/Off]                  |
+-----------------------------------------------------------+
| Progress: Blank 1 of 3                                   |
| +------------------+  +--------------------------------+ |
| | Explainer        |  | Mini-Game / Examples           | |
| | - part of speech |  | - matching / fill-in / etc     | |
| +------------------+  +--------------------------------+ |
| Word Input: [Voice] [Text] [Submit]                      |
+-----------------------------------------------------------+
| [Back] [Next Blank]                                       |
+-----------------------------------------------------------+

Key handoff:
- Submitting word creates a WordSubmission tied to blank_id.

---

### 4) Libber Video View (US4)

Screen: My Videos
- List of ready videos for that Libber
- CTA: Play video, Share with Uncle Mat (optional)

Key handoff:
- Video status transitions to completed; available for Uncle Mat review.

---

### 5) Review Submissions (US5)

Screen: Review Submissions
- Per blank: list of submissions + video preview
- Select final word or combine
- Feedback form per submission

ASCII wireframe:

+-----------------------------------------------------------+
| Header: Review Submissions   [Mad Lib Title]              |
+-----------------------------------------------------------+
| Left: Blank list (progress) | Right: Submissions list     |
| - Blank 1/12                | - video thumbnails         |
| - Blank 2/12                | - word + stats             |
|                             | - [Select Final] [Feedback]|
+-----------------------------------------------------------+
| [Combine Selected] [Next Blank]                           |
+-----------------------------------------------------------+

Key handoff:
- Final word selection updates blank status to completed.

---

### 6) Assemble Storybook (US6)

Screen: Assemble Storybook
- Timeline editor (video + images)
- Asset library (videos, images)
- Narration (record/TTS)
- Preview and Publish

ASCII wireframe:

+-----------------------------------------------------------+
| Header: Assemble Storybook   [Story Title]                |
+-----------------------------------------------------------+
| Tabs: Timeline | Assets | Narration | Preview             |
| Timeline: [segments in order]                             |
| Assets: [videos] [images]                                 |
| Narration: [Record] [TTS]                                  |
| [Save Timeline] [Publish Storybook]                        |
+-----------------------------------------------------------+

Key handoff:
- Publish triggers notifications and final storybook access.

---

### 7) Libber Final Storybook (US7)

Screen: View Storybook
- Storybook viewer with chapter-like segments
- Highlights where the Libber contributed words

---

## Integration Map (Endpoints and State Transitions)

Story lifecycle:
- POST /stories -> status draft
- PATCH /stories/{id} -> still draft
- POST /stories/{id}/finalize -> status finalized
- POST /stories/{id}/madlibize -> mad_lib draft
- POST /mad-libs/{id}/blanks -> blanks saved
- POST /mad-libs/{id}/submit -> mad_lib submitted
- (Session creation implied) -> sessions pending for Libbers
- (Submissions endpoints implied) -> submissions created
- (Video generation implied) -> videos completed
- (Review endpoints implied) -> blank final word selected
- (Storybook endpoints implied) -> storybook assembled and published

Current contract gap notes:
- contracts/stories-api.md uses both /mad-libs and /madlibs in different places.
- There is a typo: POST /stories/{story_id}/madlibi ze in contracts/stories-api.md.
- Missing contracts for sessions/submissions/storybooks/notifications should be authored.

---

## Integration Points and Expected IO

1) Finalize Story -> Madlibize
- Input: story_id (status finalized)
- Output: mad_lib_id + suggestions
- UI: button from Story editor or Story list

2) Submit Mad Lib -> Session Creation
- Input: mad_lib_id
- Output: learning sessions for Libbers (3 blanks each)
- UI: confirmation + dashboard showing sessions created

3) Session Completion -> Submissions
- Input: blank_id + word + input_method
- Output: submission_id + moderation status
- UI: success feedback + session progress

4) Submissions -> Video Generation
- Input: submission_id
- Output: video_id + ready notification
- UI: pending state, then My Videos list

5) Video -> Review
- Input: blank_id, submissions
- Output: final selection / combined word
- UI: review grid + compare modal

6) Final Selections -> Storybook
- Input: final words, videos
- Output: storybook draft + timeline assets
- UI: timeline editor seeded with clips in story order

7) Publish -> Final Viewing
- Input: storybook_id
- Output: notifications + viewer
- UI: storybook viewer with highlights

---

## Suggested Cross-Role Navigation Cues

- Uncle Mat dashboard cards should show the next required action (e.g., "Finalize Story", "Submit Mad Lib", "Review 3 Blanks", "Assemble Storybook").
- Libber home should always surface the next learning session or ready video.
- After each action, display a short "what happens next" message with a CTA.

---

## Open Questions and Decisions Needed

- Are sessions created immediately on mad lib submit, or are they scheduled by availability?
- Is video generation triggered per submission or after all submissions for a blank?
- Is blank-level feedback sent immediately or after the final word is chosen?
- How are multiple Uncle Mats coordinating when selecting final words?

