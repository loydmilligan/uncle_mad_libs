# Integration Test Framework (Manual or AI-Driven)

This framework defines end-to-end and handoff tests across the workflow. It is designed so a human tester or an AI agent can execute each test and confirm outputs are ingestible by the next stage.

## Principles

- Every test validates one handoff artifact is usable by the next step.
- Tests can be run manually (UI) or via API + UI verification.
- Each test includes clear preconditions and expected outputs.

## Test Data Conventions

Use consistent IDs:
- group_id: G1
- uncle_mat_user: U_UNCLE
- libber_user: U_LIBBER
- story_id: S1
- mad_lib_id: M1
- session_id: LS1
- submission_id: SUB1
- storybook_id: SB1


## Test Suite A: Story Creation to Madlibize

### A1 - Create Story Draft (US1)
Preconditions:
- U_UNCLE is authenticated and member of group G1.

Steps:
1) POST /stories with group_id=G1, title, story_type, ai_prompt.
2) Verify response contains story_id (S1), story_text, story_elements.
3) GET /stories/{S1} and confirm status is draft.

Expected:
- story_text present and non-empty.
- story_elements has characters, setting, plot, moral, style.
- status = draft.

Handoff validation:
- story_id is available for edit and finalize.

### A2 - Edit Story Elements and Finalize (US1)
Preconditions:
- Story S1 exists with status draft.

Steps:
1) PATCH /stories/{S1} with updated story_elements.
2) POST /stories/{S1}/finalize.
3) GET /stories/{S1} and verify status = finalized.

Expected:
- story_elements updates persist.
- finalized_at is set.

Handoff validation:
- finalized story ready for madlibize.

### A3 - Madlibize Story (US2)
Preconditions:
- Story S1 finalized.

Steps:
1) POST /stories/{S1}/madlibize.
2) Verify response includes mad_lib_id (M1) and suggested blanks.

Expected:
- suggestions have position, original_word, part_of_speech.
- count is within requested min/max if params supported.

Handoff validation:
- mad_lib_id and blanks usable for edit.

### A4 - Approve and Save Blanks (US2)
Preconditions:
- M1 exists.

Steps:
1) POST /mad-libs/{M1}/blanks with selected suggestions.
2) GET /mad-libs/{M1}/preview.

Expected:
- preview_text contains placeholders for blanks.
- blanks count >= 3.

Handoff validation:
- blanks are ready for session creation on submit.

### A5 - Submit Mad Lib (US2)
Preconditions:
- M1 has >= 3 blanks.

Steps:
1) POST /mad-libs/{M1}/submit.

Expected:
- status becomes submitted.
- notifications_sent >= 1 (if Libbers exist).

Handoff validation:
- sessions can be created for Libbers.


## Test Suite B: Learning Session to Submissions

### B1 - Create or Fetch Session (US3)
Preconditions:
- M1 is submitted.
- U_LIBBER is a member of group G1.

Steps (API contract missing, adapt once defined):
1) GET /sessions?user_id=U_LIBBER&status=pending.
2) Select session_id (LS1).

Expected:
- session has exactly 3 blanks.
- status = pending or in_progress.

Handoff validation:
- session_id usable in session view.

### B2 - Complete Learning Activities (US3)
Preconditions:
- LS1 exists with 3 blanks.

Steps:
1) GET /sessions/{LS1}/activities.
2) Complete each activity (POST /sessions/{LS1}/activities/{id}/complete).

Expected:
- activities mark complete.
- progress saved.

Handoff validation:
- each blank is ready for word submission.

### B3 - Submit Words (Text) (US3)
Preconditions:
- LS1 activities complete.

Steps:
1) POST /sessions/{LS1}/submit-word { blank_id, word, input_method=text } for each blank.

Expected:
- submission_id returned.
- moderation_status pending or approved.

Handoff validation:
- submissions available for review and video generation.

### B4 - Submit Words (Voice) (US3)
Preconditions:
- LS1 exists.

Steps:
1) POST /sessions/{LS1}/submit-word/voice with audio.

Expected:
- transcription returned with confidence.
- submission_id created.

Handoff validation:
- submission is equivalent to text submission.

### B5 - Complete Session (US3)
Preconditions:
- 3 submissions created for LS1.

Steps:
1) POST /sessions/{LS1}/complete.

Expected:
- status = completed.
- completion feedback displayed in UI.

Handoff validation:
- triggers video generation.


## Test Suite C: Video Generation to Review

### C1 - Video Generation Pipeline (US4)
Preconditions:
- At least one submission exists.

Steps (API contract missing):
1) Wait for video worker or trigger POST /videos/generate with submission_id.
2) Poll GET /videos/{id} until status = completed.

Expected:
- video_url is populated.
- ready notification for Libber.

Handoff validation:
- Uncle Mat can access video via submissions list.

### C2 - Libber Video View (US4)
Preconditions:
- video_url exists.

Steps:
1) Open My Videos page.
2) Play video.

Expected:
- playback works on mobile/tablet.

Handoff validation:
- video is accessible to review flow.


## Test Suite D: Review to Storybook

### D1 - Review Submissions (US5)
Preconditions:
- Submissions exist for a blank.

Steps:
1) GET /madlibs/{M1}/submissions or equivalent.
2) Verify each submission shows word + video.

Expected:
- all submissions displayed.

Handoff validation:
- selection action is enabled.

### D2 - Select Final Word (US5)
Preconditions:
- Submissions exist.

Steps:
1) POST /blanks/{blank_id}/select-final with submission_id.

Expected:
- blank status = completed.
- story text updated with selected word.

Handoff validation:
- completed story feeds into storybook assembly.

### D3 - Combine Submissions (US5)
Preconditions:
- 2+ submissions exist.

Steps:
1) POST /blanks/{blank_id}/combine with submission_ids.

Expected:
- combined word stored.
- new video generated if required.

Handoff validation:
- combined word appears in storybook assets.


## Test Suite E: Storybook Assembly to Publish

### E1 - Create Storybook Draft (US6)
Preconditions:
- All blanks have final words.

Steps:
1) POST /storybooks with story_id.
2) GET /storybooks/{id} to confirm draft.

Expected:
- storybook contains assets from videos and images.

Handoff validation:
- timeline can be edited.

### E2 - Edit Timeline (US6)
Preconditions:
- storybook draft exists.

Steps:
1) PUT /storybooks/{id}/timeline with ordered segments.

Expected:
- timeline saved and retrievable.

Handoff validation:
- timeline preview plays in order.

### E3 - Add Narration (US6)
Preconditions:
- storybook exists.

Steps:
1) POST /storybooks/{id}/narration (audio or TTS).

Expected:
- narration_url attached.

Handoff validation:
- publish action enabled.

### E4 - Publish Storybook (US6)
Preconditions:
- timeline has segments and narration_url exists.

Steps:
1) POST /storybooks/{id}/publish.

Expected:
- status = published.
- notifications sent to Libbers.

Handoff validation:
- Libbers can open final storybook.


## Test Suite F: Final Viewing

### F1 - Libber View Final Storybook (US7)
Preconditions:
- storybook published.

Steps:
1) Libber opens storybook from notifications.
2) Verify highlights for contributed words.

Expected:
- playback works and highlights appear.


## Negative and Edge Tests (Cross-Cutting)

- Inappropriate word submission triggers moderation and blocks selection.
- Libber starts session but abandons; session remains incomplete and resumable.
- Madlib submit with fewer than 3 blanks fails with 400.
- Story finalize without story_elements fails validation.
- Video generation timeout shows retry state.
- Offline voice submission queues and retries (if supported).


## UI Integration Checks

- Each primary page shows the next action CTA after completion.
- After a handoff, the next page can be reached in 1 click.
- Mobile/touch sizing for inputs and buttons is reasonable.


## Gaps to Fill in Contracts

To make these tests executable, add contracts for:
- sessions-api.md (session create, activities, submit word, complete)
- submissions-api.md (list submissions, select final, combine)
- storybooks-api.md (create, update timeline, add narration, publish)
- notifications-api.md (list, mark read, delivery)

