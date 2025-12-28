## Uncle Mad Libbers – Delivery Map & Integration Notes

This map captures every major chunk of the application, the inputs/outputs each slice needs, and where the testing checkpoints happen. Each step must be fully testable (automation + manual QA) before moving forward.

### Phase 1: Auth + Groups + Purpose-Driven Story Chat
- **Scope**: user registration/login, group membership, OpenRouter settings, AI chat to draft a story, finalize story text.
- **Inputs**: none (fresh start apart from environment config).
- **Outputs**: `Story` records with finalized `story_text`, chat history, optional placeholder `story_elements`.
- **Testing Break**: After verifying users can create groups, configure OpenRouter, chat with AI, and finalize a story end-to-end.
- **Next Phase Needs**: A finalized story (title + story text) that can be fed into metadata parsing.

### Phase 2: Metadata Parsing (Pre-Madlibization Gate)
- **Scope**: explicit action to parse `story_text` into structured metadata (characters, setting, plot, moral, style, themes), stored in `story.story_elements`. Editable via UI.
- **Inputs**: finalized story from Phase 1.
- **Outputs**: validated `story_elements` JSON that downstream workflows can rely on.
- **Testing Break**: After confirming metadata generation and manual editing work reliably and the API rejects incomplete results.
- **Next Phase Needs**: Stories now carry clean metadata so future services (archetypes, blanks, sessions) can consume consistent structures.

### Phase 3: Archetype Library Bootstrap
- **Scope**: seed 8–10 archetypes, allow optional selection during story creation, and wire prompts so archetype structure guides the chat without overriding user inputs.
- **Inputs**: Phase 1 story creation workflow + metadata schema from Phase 2.
- **Outputs**: Stories tagged with an archetype (optional), prompt metadata referencing archetype attributes, and sample blank seeds kept with each archetype for later use.
- **Testing Break**: After ensuring archetype selection influences prompts, stories store the association, and metadata/editor flows still function.
- **Next Phase Needs**: Archetype info available to the madlibization service to pre-populate blank suggestions or educational hints.

### Phase 4: Madlibization Workflow (High-Level Preview)
- **Scope**: convert stories with metadata into mad libs. Includes blank suggestion (traditional + relational), manual adjustments, approval flow, and submission to Libbers.
- **Inputs**: Finalized `story_text`, validated `story_elements`, optional `archetype` association, and blank seeds from Phase 3.
- **Outputs**: `MadLib` entities with ordered blanks, each carrying type, context, and references. This becomes the input for learning sessions.
- **Testing Break**: Once Uncle Mat can run analysis, approve blanks, and publish a mad lib for the group.
- **Next Phase Needs**: Approved blanks grouped into sessions for Libbers; educational content references blank metadata and archetype cues.

### Phase 5: Libber Learning Sessions
- **Scope**: manage three-word sessions, educational mini-games, voice/text input, moderation, and progress tracking.
- **Inputs**: Published mad libs with blanks (Phase 4), user/group data (Phase 1), metadata for educational hints (Phase 2/3).
- **Outputs**: `LearningSession`, `LearningActivity`, and `WordSubmission` records tied to blanks.
- **Testing Break**: After Libbers can complete sessions and Uncle Mats can review progress data.
- **Next Phase Needs**: Word submissions ready for video generation and feedback flows.

### Phase 6: Video Generation & Media Handling
- **Scope**: integrate Runway (per original spec) to create videos per submission, manage status, and surface to Libbers.
- **Inputs**: Word submissions + story context + blank metadata.
- **Outputs**: Video assets stored via S3 + references for playback.
- **Testing Break**: After verifying video jobs queue, status updates, and playback.
- **Next Phase Needs**: Videos plus submissions available for Uncle Mat review/feedback and final story assembly.

### Phase 7: Uncle Mat Review & Feedback
- **Scope**: Uncle Mat reviews submissions, selects winners or combines words, provides feedback to Libbers.
- **Inputs**: Word submissions, generated videos, metadata.
- **Outputs**: Final selected words per blank, feedback messages, any re-generated videos for combined words.
- **Testing Break**: After Uncle Mat can finalize each blank and send feedback.
- **Next Phase Needs**: Finalized blanks and videos ready for storybook assembly.

### Phase 8: Final Story Assembly & Playback
- **Scope**: assemble videos, transition images, narration (TTS or recorded), and produce final digital story books. Provide playback experience for Libbers.
- **Inputs**: Final blanks, videos, transitional media, narration audio.
- **Outputs**: `StoryBook` entities and playable media sequences.
- **Testing Break**: After storybook playback works end-to-end.
- **Next Phase Needs**: Completed storybooks feed into notification system and library views.

### Phase 9: Notifications & Activity Feeds
- **Scope**: integrate ntfy for push/in-app notifications (new blanks, videos ready, final book available, feedback). Activity feeds summarizing events.
- **Inputs**: Events from earlier phases (sessions assigned, video complete, feedback posted, storybook published).
- **Outputs**: Notification records + ntfy pushes.
- **Testing Break**: Once notifications reliably reach users and preferences/settings can be managed.

### Phase 10: Polish & Cross-Cutting Enhancements
- Accessibility improvements, performance tuning, analytics, content moderation refinements, and any outstanding spec requirements.
- **Testing Break**: Rolling—ensure no regression in previous phases.

---

**Integration Reminder**: Each phase’s API/DB contracts must be respected by the subsequent one. Provide clear interface docs at each testing break (e.g., what fields in `story_elements` are guaranteed, what blank data is required by sessions, etc.) so future builders know exactly how to consume the previous step’s output.
