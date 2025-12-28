# Integration & E2E Checklist: Uncle Mad Libs

**Purpose**: Validate end-to-end functionality of all user stories via UI, audit AI integrations, ensure UX quality for family use
**Created**: 2025-12-27
**Feature**: [spec.md](../spec.md)
**Depth**: PR Review / Release Gate (family use - needs to work reliably)
**Focus Areas**: UI/E2E integration, AI audit, UX quality, Libber usability

---

## Test Automation Status

### Backend Tests (pytest)

- [ ] CHK001 All existing pytest unit tests pass (`cd backend && pytest tests/unit -v`)
- [ ] CHK002 All existing pytest integration tests pass (`cd backend && pytest tests/integration -v`)
- [ ] CHK003 Test coverage for critical paths: auth, story CRUD, madlib CRUD, session management
- [ ] CHK004 API contract tests validate request/response schemas match spec

### Frontend Tests (Playwright)

- [ ] CHK005 All existing Playwright E2E tests pass (`cd frontend && npm run test:e2e`)
- [ ] CHK006 E2E tests cover login/registration flow
- [ ] CHK007 E2E tests cover story creation flow (US1)
- [ ] CHK008 E2E tests cover madlibization flow (US2)
- [ ] CHK009 E2E tests cover learning session flow (US3)
- [ ] CHK010 Consider adding Playwright tests for US4-US7 flows

---

## AI Integration Audit

### OpenRouter (Story Generation & Madlibization)

- [ ] CHK011 `OPENROUTER_API_KEY` is configured in `.env` and functional
- [ ] CHK012 `OPENROUTER_STORY_MODEL` (default: `anthropic/claude-3.5-sonnet`) - verify story generation works
- [ ] CHK013 `OPENROUTER_MADLIB_MODEL` (default: `anthropic/claude-sonnet-4.5`) - verify blank analysis works
- [ ] CHK014 `backend/src/integrations/claude_client.py` - OpenRouter client functional (story gen, text gen)
- [ ] CHK015 `backend/src/services/story_service.py:209` - `generate_story_async()` returns valid story
- [ ] CHK016 `backend/src/services/madlib_service.py:284` - blank analysis via OpenRouter works
- [ ] CHK017 `backend/src/services/combination_service.py:183` - word combination AI works
- [ ] CHK018 `backend/src/utils/relational_validators.py` - synonym/antonym/rhyme validation via AI works

### OpenAI (DALL-E Image Generation)

- [ ] CHK019 `OPENAI_API_KEY` is configured in `.env` and functional
- [ ] CHK020 `backend/src/integrations/dalle_client.py` - DALL-E client initialized correctly
- [ ] CHK021 `backend/src/services/image_service.py:49` - transition image generation works
- [ ] CHK022 `backend/src/services/image_service.py:108` - cover image generation works

### Deepgram (Speech-to-Text)

- [ ] CHK023 `DEEPGRAM_API_KEY` is configured in `.env` and functional
- [ ] CHK024 `backend/src/integrations/deepgram_client.py` - client initialized correctly
- [ ] CHK025 `backend/src/api/v1/transcribe.py:57` - transcription endpoint works
- [ ] CHK026 `backend/src/services/submission_service.py:145` - voice submission transcription works
- [ ] CHK027 Voice transcription accuracy adequate for child speech (ages 5-10)

### ElevenLabs (Text-to-Speech)

- [ ] CHK028 `ELEVENLABS_API_KEY` is configured in `.env` and functional
- [ ] CHK029 `backend/src/integrations/elevenlabs_client.py` - client initialized correctly
- [ ] CHK030 `backend/src/services/narration_service.py:45` - TTS generation works
- [ ] CHK031 Generated audio is clear and appropriate for children

### Runway (Video Generation)

- [ ] CHK032 `RUNWAY_API_KEY` is configured in `.env` and functional
- [ ] CHK033 `RUNWAY_WEBHOOK_SECRET` is configured for status callbacks
- [ ] CHK034 `backend/src/integrations/runway_client.py` - client initialized correctly
- [ ] CHK035 `backend/src/services/video_service.py:139` - video generation triggers successfully
- [ ] CHK036 `backend/src/services/video_service.py:200` - video status polling works
- [ ] CHK037 Generated videos download and store to S3 correctly

### Content Moderation

- [ ] CHK038 `backend/src/services/moderation_service.py:236` - Claude-based moderation works
- [ ] CHK039 Inappropriate content is flagged before display to Libbers
- [ ] CHK040 Moderation latency is acceptable (<1 second per spec)

### AWS S3 / CloudFront

- [ ] CHK041 `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY` configured
- [ ] CHK042 `S3_BUCKET_NAME` exists and is accessible
- [ ] CHK043 `CLOUDFRONT_DOMAIN` configured (if using CDN)
- [ ] CHK044 File uploads work (images, audio, video)
- [ ] CHK045 File retrieval/streaming works

### Notifications (ntfy / Email)

- [ ] CHK046 `NTFY_SERVER_URL` and `NTFY_TOPIC` configured (if using push)
- [ ] CHK047 `SMTP_*` settings configured (if using email)
- [ ] CHK048 `backend/src/services/notification_service.py` - notification delivery works

---

## Manual E2E Testing: User Story 1 - Uncle Mat Creates Story

**Goal**: Uncle Mat creates a complete story using AI chat, edits elements, saves/finalizes

### Navigation & Entry

- [ ] CHK049 Uncle Mat can log in successfully
- [ ] CHK050 Dashboard clearly shows "Create New Story" action (visual prominence)
- [ ] CHK051 Navigation to story creation is intuitive (≤2 clicks from dashboard)

### Chat Interface (CreateStory.tsx)

- [ ] CHK052 Chat interface loads without errors
- [ ] CHK053 AI provides helpful initial prompts for story type/theme
- [ ] CHK054 User messages send and AI responds within reasonable time
- [ ] CHK055 Chat history persists during session
- [ ] CHK056 Story generation completes with full narrative (beginning/middle/end)

### Story Elements Form (StoryElementsForm.tsx)

- [ ] CHK057 Generated story displays structured elements (characters, setting, moral, style)
- [ ] CHK058 All elements are editable inline
- [ ] CHK059 Changes to elements reflect in story preview
- [ ] CHK060 Character list shows main characters and antagonist/obstacle

### Story Preview & Save

- [ ] CHK061 Complete story text is visible and readable
- [ ] CHK062 Auto-save works (draft saved every 5 seconds of inactivity)
- [ ] CHK063 Manual save button works
- [ ] CHK064 "Finalize Story" action is clearly visible
- [ ] CHK065 Finalized story transitions to madlibization workflow option

### Draft Management (DraftStories.tsx)

- [ ] CHK066 Draft stories list displays correctly
- [ ] CHK067 "Resume Editing" loads draft with all prior content
- [ ] CHK068 Delete draft functionality works

### UX Quality - US1

- [ ] CHK069 Visual hierarchy guides user through chat → elements → preview → save flow
- [ ] CHK070 Current step/state is clearly indicated (color, outline, position)
- [ ] CHK071 Error states are clear and actionable
- [ ] CHK072 Loading states (spinners, shimmers) indicate AI processing
- [ ] CHK073 No superfluous steps in the workflow

---

## Manual E2E Testing: User Story 2 - Uncle Mat Madlibizes Story

**Goal**: Uncle Mat converts finalized story into mad lib with AI-suggested blanks

### Entry & Navigation

- [ ] CHK074 Finalized stories list shows "Madlibize" action
- [ ] CHK075 Navigation from US1 completion to madlibization is smooth
- [ ] CHK076 MadlibizeStory.tsx loads with story content

### Blank Analysis (AI Suggestions)

- [ ] CHK077 AI analysis triggers and shows loading state
- [ ] CHK078 Suggested blanks appear highlighted in story context
- [ ] CHK079 Each suggestion shows part of speech label (noun, verb, adjective, etc.)
- [ ] CHK080 Relational blanks (rhyme, synonym, antonym, homophone) show reference word
- [ ] CHK081 Variety of blank types suggested (not all same type)

### Blank Approval Workflow

- [ ] CHK082 Uncle Mat can approve individual suggestions
- [ ] CHK083 Uncle Mat can reject individual suggestions
- [ ] CHK084 Uncle Mat can manually add blanks not suggested
- [ ] CHK085 Blank count/summary is visible
- [ ] CHK086 StoryWithBlanks.tsx shows approved blanks in context

### Submission to Libbers

- [ ] CHK087 "Submit to Libbers" action is clearly visible
- [ ] CHK088 Submission triggers notification to group Libbers
- [ ] CHK089 Mad lib status changes to "submitted" / "ready for Libbers"
- [ ] CHK090 Uncle Mat receives confirmation of submission

### UX Quality - US2

- [ ] CHK091 Blank suggestions are visually distinct (highlight color, outline)
- [ ] CHK092 Approved vs pending vs rejected states are clear
- [ ] CHK093 Story remains readable with blanks highlighted
- [ ] CHK094 No superfluous steps in approval workflow

---

## Manual E2E Testing: User Story 3 - Libber Learning Session

**Goal**: Libber completes 3-word session with educational activities and voice/text input

### Entry & Notification

- [ ] CHK095 Libber receives notification of available blanks (in-app or push)
- [ ] CHK096 Libber can log in successfully (simplified for children)
- [ ] CHK097 Dashboard clearly shows pending sessions / "Fill Blanks" action
- [ ] CHK098 Navigation to learning session is intuitive for children

### Session Overview (SessionOverview.tsx)

- [ ] CHK099 Session shows exactly 3 blanks to complete
- [ ] CHK100 Each blank shows part of speech clearly (child-friendly language)
- [ ] CHK101 Progress indicator shows current position (1/3, 2/3, 3/3)

### Educational Activities (BlankExplainer, MiniGames)

- [ ] CHK102 BlankExplainer provides age-appropriate explanation of part of speech
- [ ] CHK103 Audio narration reads instructions aloud (FR-032)
- [ ] CHK104 Mini-games load and function correctly
- [ ] CHK105 MiniGameMatching works with touch/click
- [ ] CHK106 MiniGameFillIn accepts input correctly
- [ ] CHK107 MiniGameMultipleChoice registers selections
- [ ] CHK108 WordExamples shows how the word type could be used
- [ ] CHK109 Learning activity completion is tracked

### Word Submission (Voice & Text)

- [ ] CHK110 VoiceInput component activates microphone
- [ ] CHK111 Voice recording shows visual feedback (waveform, recording indicator)
- [ ] CHK112 Voice transcription returns text within reasonable time
- [ ] CHK113 Text fallback input is available and functional
- [ ] CHK114 Submitted word is confirmed and saved

### Session Completion (SessionFeedback, SessionComplete.tsx)

- [ ] CHK115 After 3 words, session shows positive feedback
- [ ] CHK116 Feedback is encouraging and age-appropriate
- [ ] CHK117 Libber is told they'll get notification when results ready
- [ ] CHK118 Session data is saved for Uncle Mat review

### UX Quality - US3 (Critical for Children)

- [ ] CHK119 All text is large and readable (touch-friendly sizing)
- [ ] CHK120 Colors are bright, engaging, child-appropriate
- [ ] CHK121 Audio narration guides entire flow (optional but available)
- [ ] CHK122 Touch targets are large enough for small fingers (≥44px)
- [ ] CHK123 Progress is celebrated (animations, positive sounds)
- [ ] CHK124 Errors are gentle, not scary ("Oops! Let's try again!")
- [ ] CHK125 No confusing navigation - linear flow through session
- [ ] CHK126 Back/exit is available but not prominent (avoid accidental exits)

---

## Manual E2E Testing: User Story 4 - Libber Views Video

**Goal**: Libber views AI-generated video of their word contribution

### Video Generation (Background)

- [ ] CHK127 Video generation triggers after session completion
- [ ] CHK128 Video status can be polled / checked
- [ ] CHK129 Video completes within 5 minutes (per SC-004)
- [ ] CHK130 Video uploads to S3/CDN successfully

### Notification & Access

- [ ] CHK131 Libber receives notification when video ready (FR-019)
- [ ] CHK132 Notification links to video viewer

### Video Playback (ViewVideo.tsx, VideoPlayer.tsx)

- [ ] CHK133 Video player loads without errors
- [ ] CHK134 Video plays the correct story segment
- [ ] CHK135 Libber's word choice is visible/audible in video
- [ ] CHK136 Playback controls work (play, pause, restart)
- [ ] CHK137 Video quality is acceptable on mobile/tablet

### Video Gallery (MyVideos.tsx)

- [ ] CHK138 Libber can see all their generated videos
- [ ] CHK139 Videos are organized by story/session
- [ ] CHK140 Thumbnails or previews load correctly

### UX Quality - US4

- [ ] CHK141 Video loading shows progress/shimmer
- [ ] CHK142 Playback is smooth without buffering issues
- [ ] CHK143 Video gallery is visually appealing for children

---

## Manual E2E Testing: User Story 5 - Uncle Mat Reviews & Provides Feedback

**Goal**: Uncle Mat reviews submissions, selects final words, sends feedback

### Submission Review (ReviewSubmissions.tsx)

- [ ] CHK144 Uncle Mat can see all Libber submissions per blank
- [ ] CHK145 Each submission shows: Libber name, word, associated video
- [ ] CHK146 SubmissionComparison allows side-by-side view
- [ ] CHK147 Videos play inline for each submission

### Word Selection

- [ ] CHK148 Uncle Mat can select a Libber's word as final
- [ ] CHK149 Uncle Mat can enter custom word (combining/editing)
- [ ] CHK150 CustomWordInput triggers new video generation
- [ ] CHK151 Selected word is marked/confirmed

### Feedback Messaging (FeedbackForm.tsx)

- [ ] CHK152 Uncle Mat can write feedback message per Libber
- [ ] CHK153 Feedback templates/suggestions available (encouragement types)
- [ ] CHK154 Feedback sends successfully
- [ ] CHK155 Libber receives feedback (visible in Feedback.tsx)

### UX Quality - US5

- [ ] CHK156 Review interface handles multiple Libbers clearly
- [ ] CHK157 Current blank being reviewed is highlighted
- [ ] CHK158 Progress through all blanks is trackable

---

## Manual E2E Testing: User Story 6 - Uncle Mat Assembles Story Book

**Goal**: Uncle Mat arranges videos, adds images, records narration, publishes

### Entry (AssembleStoryBook.tsx)

- [ ] CHK159 Access to storybook assembly after all words selected
- [ ] CHK160 Timeline shows all video clips in story order

### Timeline Editing (TimelineEditor.tsx)

- [ ] CHK161 Drag-and-drop reordering works
- [ ] CHK162 Video clips play in timeline
- [ ] CHK163 Gaps/transitions can be inserted

### Image Generation (ImageGenerator.tsx, AssetLibrary.tsx)

- [ ] CHK164 AI image generation for transitions works
- [ ] CHK165 Generated images appear in asset library
- [ ] CHK166 Images can be inserted into timeline

### Audio Narration

- [ ] CHK167 AudioRecorder captures Uncle Mat voice recording
- [ ] CHK168 TTSGenerator creates narration from story text
- [ ] CHK169 Audio synchronizes with video timeline
- [ ] CHK170 Audio preview/playback works

### Preview & Publish (StoryBookPreview.tsx)

- [ ] CHK171 Full storybook preview plays correctly
- [ ] CHK172 All assets (videos, images, audio) integrated
- [ ] CHK173 Publish action finalizes storybook
- [ ] CHK174 Libbers notified of completed storybook

### UX Quality - US6

- [ ] CHK175 Timeline is intuitive to manipulate
- [ ] CHK176 Asset library is organized and searchable
- [ ] CHK177 Preview gives accurate representation of final product

---

## Manual E2E Testing: User Story 7 - Libbers View Story Book

**Goal**: Libbers view completed storybook with contributions highlighted

### Access (MyStoryBooks.tsx)

- [ ] CHK178 Libber sees available storybooks
- [ ] CHK179 Notification links to storybook viewer

### Playback (ViewStoryBook.tsx, StoryBookViewer.tsx)

- [ ] CHK180 Storybook plays from start to end
- [ ] CHK181 Videos, images, narration all present
- [ ] CHK182 Playback is smooth on mobile/tablet

### Contribution Highlighting (ContributionHighlight.tsx)

- [ ] CHK183 Libber's contributed words are visually marked
- [ ] CHK184 Highlight occurs at correct moment in playback
- [ ] CHK185 "You contributed this!" messaging is child-friendly

### UX Quality - US7

- [ ] CHK186 Storybook loads within 3 seconds (SC-007)
- [ ] CHK187 Experience is celebratory and rewarding
- [ ] CHK188 Replay and sharing options available

---

## Cross-Cutting: Navigation & Dashboard

### Uncle Mat Dashboard (T266)

- [ ] CHK189 Dashboard shows: draft stories, submitted madlibs, pending reviews, completed storybooks
- [ ] CHK190 Each section has clear call-to-action
- [ ] CHK191 Notifications bell shows unread count
- [ ] CHK192 Navigation to all Uncle Mat workflows is clear

### Libber Dashboard (T267)

- [ ] CHK193 Dashboard shows: pending sessions, my videos, my storybooks, feedback inbox
- [ ] CHK194 Child-friendly design with large icons and minimal text
- [ ] CHK195 Audio option to read dashboard elements aloud
- [ ] CHK196 Navigation simplified for young children

### Navigation Component (T268, T269)

- [ ] CHK197 Navigation adapts to user role (Uncle Mat vs Libber)
- [ ] CHK198 Mobile menu works on touch devices
- [ ] CHK199 Current location is indicated
- [ ] CHK200 Back navigation works consistently

---

## Cross-Cutting: Groups & Onboarding

### Group Management (T256-T265)

- [ ] CHK201 Uncle Mat can create a group
- [ ] CHK202 Uncle Mat can invite Libbers by email/code
- [ ] CHK203 Libbers can accept/reject invitations
- [ ] CHK204 Group membership displays correctly
- [ ] CHK205 Stories are associated with groups

### Onboarding

- [ ] CHK206 First-time Uncle Mat gets guidance on creating first story
- [ ] CHK207 First-time Libber gets introduction to the app
- [ ] CHK208 OnboardingWizard.tsx guides new users appropriately

---

## Cross-Cutting: Error Handling & Edge Cases

- [ ] CHK209 Network errors show friendly message (not technical jargon)
- [ ] CHK210 Session timeout handles gracefully
- [ ] CHK211 Partial completion (abandoned session) can be resumed
- [ ] CHK212 Video generation failure shows retry option
- [ ] CHK213 Voice input failure falls back to text gracefully
- [ ] CHK214 Content moderation rejection explains issue to Uncle Mat

---

## Notes

- Check items off as completed: `[x]`
- Add findings/issues inline as sub-bullets
- For failed items, create corresponding tasks in tasks.md or GitHub issues
- Priority: US1-US3 are critical path; US4-US7 follow
- Libber UX (CHK119-CHK126, CHK193-CHK196) requires extra attention for child usability
