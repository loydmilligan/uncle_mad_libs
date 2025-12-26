# Tasks: Uncle Mad Libs - Interactive Story Creation Platform

**Feature Branch**: `001-uncle-mad-libs`
**Input**: Design documents from `/specs/001-uncle-mad-libs/`
**Prerequisites**: spec.md, plan.md, research.md, data-model.md, contracts/

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

---

## Phase 1: Setup (Project Initialization)

**Purpose**: Initialize project structure and development environment

- [X] T001 Create monorepo structure with backend/, frontend/, shared/ directories at repository root
- [X] T002 [P] Initialize backend Python project with Poetry in backend/pyproject.toml
- [X] T003 [P] Initialize frontend React TypeScript project with Vite in frontend/package.json
- [X] T004 [P] Initialize shared types package in shared/package.json
- [X] T005 [P] Configure ESLint and Prettier for frontend in frontend/.eslintrc.json
- [X] T006 [P] Configure Black and Ruff for backend in backend/pyproject.toml
- [X] T007 [P] Setup Git hooks with pre-commit in .pre-commit-config.yaml
- [X] T008 [P] Create Docker Compose for local development in docker-compose.yml (PostgreSQL, Redis)
- [X] T009 Create .env.example files in backend/.env.example and frontend/.env.example
- [X] T010 [P] Setup GitHub Actions workflow for CI in .github/workflows/ci.yml
- [X] T011 Document development setup in README.md at repository root

**Checkpoint**: ✅ COMPLETE - Project structure initialized and development tools configured

---

## Phase 2: Foundational (Core Infrastructure - BLOCKS ALL STORIES)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**Critical**: No user story work can begin until this phase is complete

### Database & Core Models

- [X] T012 Setup PostgreSQL schema with Alembic in backend/alembic.ini
- [X] T013 [P] Create User model in backend/src/models/user.py
- [X] T014 [P] Create Group model in backend/src/models/group.py
- [X] T015 [P] Create GroupMember model in backend/src/models/group_member.py
- [X] T016 Create database migration for User, Group, GroupMember in backend/alembic/versions/001_initial_users_groups.py
- [X] T017 Create enum types for UserRole, GroupMemberStatus in backend/src/models/enums.py

### Authentication & Authorization

- [X] T018 Implement JWT authentication service in backend/src/services/auth_service.py
- [X] T019 Implement password hashing utilities in backend/src/utils/password.py
- [X] T020 Create auth middleware for FastAPI in backend/src/middleware/auth.py
- [X] T021 Implement role-based authorization decorators in backend/src/middleware/rbac.py
- [X] T022 Create auth endpoints (login, register, refresh) in backend/src/api/v1/auth.py

### API Infrastructure

- [X] T023 Setup FastAPI application with CORS in backend/src/main.py
- [X] T024 Create API router structure in backend/src/api/v1/__init__.py
- [X] T025 Implement global error handlers in backend/src/middleware/error_handler.py
- [X] T026 Create Pydantic base schemas in backend/src/schemas/base.py
- [X] T027 Implement request logging middleware in backend/src/middleware/logging.py
- [X] T028 Setup API rate limiting with Redis in backend/src/middleware/rate_limit.py

### Frontend Foundation

- [X] T029 Setup Chakra UI theme configuration in frontend/src/theme/index.ts
- [X] T030 Create responsive layout components in frontend/src/components/common/Layout.tsx
- [X] T031 Setup Zustand store structure in frontend/src/store/index.ts
- [X] T032 Create auth store in frontend/src/store/authStore.ts
- [X] T033 Setup React Query client in frontend/src/services/queryClient.ts
- [X] T034 Create API client with axios in frontend/src/services/api.ts
- [X] T035 Implement auth API service in frontend/src/services/authService.ts
- [X] T036 Create protected route component in frontend/src/components/common/ProtectedRoute.tsx
- [X] T037 Create login page in frontend/src/pages/shared/Login.tsx
- [X] T038 Create registration page in frontend/src/pages/shared/Register.tsx

### Background Jobs & Storage

- [X] T039 Setup Celery with Redis broker in backend/src/workers/celery_app.py
- [X] T040 Configure AWS S3 client in backend/src/integrations/s3_client.py
- [X] T041 Create file upload utilities in backend/src/utils/storage.py

### Shared Types

- [X] T042 [P] Define User types in shared/types/user.ts
- [X] T043 [P] Define Group types in shared/types/group.ts
- [X] T044 [P] Define API response types in shared/types/api.ts
- [X] T045 [P] Define enum types in shared/types/enums.ts

**Checkpoint**: ✅ COMPLETE - Foundation ready! All 34 foundational tasks complete. Authentication works, API infrastructure operational, background jobs configured, shared types defined. User story implementation can now begin in parallel.

---

## Phase 3: User Story 1 - Uncle Mat Creates Story with AI (Priority: P1)

**Goal**: Enable Uncle Mats to create stories using AI-powered chat with structured metadata and editing capabilities

**Independent Test**: Uncle Mat can start chat session, generate complete story with characters/setting/plot/moral, edit any element, and save finalized story

### Backend Models & Database

- [X] T046 Create Story model in backend/src/models/story.py
- [X] T047 Create database migration for Story table in backend/alembic/versions/002_stories.py
- [X] T048 Define StoryType and StoryStatus enums in backend/src/models/enums.py

### Backend Services

- [X] T049 Implement Anthropic Claude client in backend/src/integrations/claude_client.py
- [X] T050 Create story generation service in backend/src/services/story_service.py
- [X] T051 Implement chat session management in backend/src/services/chat_service.py
- [X] T052 Create story elements parser in backend/src/utils/story_parser.py
- [X] T053 Implement story validation service in backend/src/services/validation_service.py

### Backend API Endpoints

- [X] T054 Create story schemas in backend/src/schemas/story.py
- [X] T055 Implement POST /api/v1/stories (create story) in backend/src/api/v1/stories.py
- [X] T056 Implement GET /api/v1/stories/{id} (get story) in backend/src/api/v1/stories.py
- [X] T057 Implement PUT /api/v1/stories/{id} (update story) in backend/src/api/v1/stories.py
- [X] T058 Implement POST /api/v1/stories/{id}/finalize (finalize story) in backend/src/api/v1/stories.py
- [X] T059 Implement POST /api/v1/chat/stories (chat session) in backend/src/api/v1/chat.py
- [X] T060 Implement GET /api/v1/chat/stories/{session_id}/messages (get chat history) in backend/src/api/v1/chat.py

### Frontend Services & State

- [X] T061 Create story types in shared/types/story.ts
- [X] T062 Create story store in frontend/src/store/storyStore.ts
- [X] T063 Create story API service in frontend/src/services/storyService.ts
- [X] T064 Create chat API service in frontend/src/services/chatService.ts

### Frontend Components

- [X] T065 [P] Create ChatInterface component in frontend/src/components/story/ChatInterface.tsx
- [X] T066 [P] Create StoryElementsForm component in frontend/src/components/story/StoryElementsForm.tsx
- [~] T067 [P] Create CharacterEditor component in frontend/src/components/story/CharacterEditor.tsx
- [~] T068 [P] Create PlotEditor component in frontend/src/components/story/PlotEditor.tsx
- [X] T069 [P] Create StoryPreview component in frontend/src/components/story/StoryPreview.tsx
- [X] T070 Create story creation page in frontend/src/pages/uncle-mat/CreateStory.tsx
- [X] T071 Create story editor page in frontend/src/pages/uncle-mat/EditStory.tsx

### Integration

- [X] T072 [US1] Integrate chat interface with Claude API endpoints
- [X] T073 [US1] Add story elements editing workflow
- [X] T074 [US1] Implement story save and finalization flow
- [X] T074a [US1] Add auto-save for story drafts (every 5 seconds of inactivity) in frontend/src/pages/uncle-mat/CreateStory.tsx
- [X] T074b [US1] Implement GET /api/v1/stories/drafts endpoint for Uncle Mat's draft stories in backend/src/api/v1/stories.py
- [X] T074c [US1] Create DraftStories list page in frontend/src/pages/uncle-mat/DraftStories.tsx
- [X] T074d [US1] Add "Resume Editing" workflow from drafts list with resumeId query parameter in frontend/src/pages/uncle-mat/CreateStory.tsx

**Checkpoint**: Uncle Mats can create, edit, and finalize stories using AI chat with auto-save and draft management

---

## Phase 4: User Story 2 - Uncle Mat Madlibizes Story (Priority: P2)

**Goal**: Enable Uncle Mats to convert finalized stories into mad libs by identifying and approving blanks

**Independent Test**: Uncle Mat can take existing story, run AI madlibization workflow, review/approve/edit suggested blanks, and submit mad lib to Libbers

### Backend Models & Database

- [X] T075 Create MadLib model in backend/src/models/madlib.py
- [X] T076 Create Blank model with support for traditional POS and relational blank types (reference_word, reference_position fields) in backend/src/models/blank.py
- [X] T077 Create database migration for MadLib and Blank tables in backend/alembic/versions/003_madlibs_blanks.py
- [X] T078 Define BlankType enum (11 types: noun, proper_noun, verb, adjective, adverb, interjection, interrogative, homophone, synonym, antonym, rhyme) and BlankStatus enum in backend/src/models/enums.py

### Backend Services

- [X] T079 Implement madlib analysis service using Claude with explicit prompts for relational blanks (rhyme, homophone, synonym, antonym) in backend/src/services/madlib_service.py
- [X] T080 Create blank suggestion engine that identifies both traditional POS and relational blank opportunities in backend/src/services/blank_suggestion_service.py
- [X] T081 Implement blank validation service (handles traditional POS + relational types with phonetic/semantic checking) in backend/src/services/blank_validator.py
- [X] T081a Install phonetic library (pronouncing) for rhyme/homophone validation in backend/pyproject.toml
- [X] T081b Implement relational blank validators (rhyme checker, homophone checker, synonym/antonym via AI) in backend/src/utils/relational_validators.py
- [X] T082 Create educational content generator that handles reference words for relational blanks in backend/src/services/educational_content_service.py

### Backend API Endpoints

- [X] T083 Create madlib schemas in backend/src/schemas/madlib.py
- [X] T084 Create blank schemas in backend/src/schemas/blank.py
- [X] T085 Implement POST /api/v1/stories/{id}/madlib/analyze (analyze story) in backend/src/api/v1/madlibs.py
- [X] T086 Implement POST /api/v1/madlibs (create madlib) in backend/src/api/v1/madlibs.py
- [X] T087 Implement GET /api/v1/madlibs/{id} (get madlib with blanks) in backend/src/api/v1/madlibs.py
- [X] T088 Implement PUT /api/v1/madlibs/{id}/blanks (update blanks) in backend/src/api/v1/madlibs.py
- [X] T089 Implement POST /api/v1/madlibs/{id}/submit (submit to Libbers) in backend/src/api/v1/madlibs.py

### Frontend Services & State

- [X] T090 Create madlib types in shared/types/madlib.ts
- [X] T091 Create blank types in shared/types/blank.ts
- [X] T092 Create madlib store in frontend/src/store/madlibStore.ts
- [X] T093 Create madlib API service in frontend/src/services/madlibService.ts

### Frontend Components

- [x] T094 [P] Create MadlibEditor component in frontend/src/components/story/MadlibEditor.tsx
- [x] T095 [P] Create BlankSuggestionList component in frontend/src/components/story/BlankSuggestionList.tsx
- [x] T096 [P] Create BlankPreview component in frontend/src/components/story/BlankPreview.tsx
- [x] T097 [P] Create StoryWithBlanks component in frontend/src/components/story/StoryWithBlanks.tsx
- [x] T098 Create madlibization workflow page in frontend/src/pages/uncle-mat/MadlibizeStory.tsx

### Integration

- [x] T099 [US2] Integrate madlib analysis with AI suggestions
- [x] T100 [US2] Implement blank approval/rejection workflow
- [x] T101 [US2] Add madlib submission and Libber notification trigger

**Checkpoint**: Uncle Mats can transform stories into interactive mad libs with educational blanks

---

## Phase 5: User Story 3 - Libber Completes Learning Session (Priority: P3)

**Goal**: Enable Libbers to complete three-word learning sessions with educational activities and voice/text input

**Independent Test**: Libber receives notification, completes session with 3 blanks, engages with educational activities, submits words via voice or text, receives positive feedback

### Backend Models & Database

- [x] T102 Create LearningSession model in backend/src/models/learning_session.py
- [x] T103 Create LearningActivity model in backend/src/models/learning_activity.py
- [x] T104 Create WordSubmission model in backend/src/models/word_submission.py
- [x] T105 Create database migration for learning tables in backend/alembic/versions/004_learning_sessions.py
- [x] T106 Define SessionStatus, ActivityType, InputMethod, ModerationStatus enums in backend/src/models/enums.py

### Backend Services

- [x] T107 Implement session creation service in backend/src/services/session_service.py
- [x] T108 Create learning activity generator in backend/src/services/activity_service.py
- [x] T109 Implement Deepgram STT client in backend/src/integrations/deepgram_client.py
- [x] T110 Create word submission service in backend/src/services/submission_service.py
- [x] T111 Implement content moderation service in backend/src/services/moderation_service.py
- [x] T112 Create session completion service in backend/src/services/session_completion_service.py

### Backend API Endpoints

- [x] T113 Create session schemas in backend/src/schemas/session.py
- [x] T114 Create activity schemas in backend/src/schemas/activity.py
- [x] T115 Create submission schemas in backend/src/schemas/submission.py
- [x] T116 Implement GET /api/v1/libbers/sessions/next (get next session) in backend/src/api/v1/sessions.py
- [x] T117 Implement GET /api/v1/sessions/{id} (get session details) in backend/src/api/v1/sessions.py
- [x] T118 Implement GET /api/v1/sessions/{id}/activities (get activities) in backend/src/api/v1/sessions.py
- [x] T119 Implement POST /api/v1/sessions/{id}/submit (submit word) in backend/src/api/v1/sessions.py
- [x] T120 Implement POST /api/v1/sessions/{id}/complete (complete session) in backend/src/api/v1/sessions.py
- [x] T121 Implement POST /api/v1/transcribe (voice to text) in backend/src/api/v1/transcribe.py

### Frontend Services & State

- [x] T122 Create session types in shared/types/session.ts
- [x] T123 Create activity types in shared/types/activity.ts
- [x] T124 Create submission types in shared/types/submission.ts
- [x] T125 Create session store in frontend/src/store/sessionStore.ts
- [x] T126 Create session API service in frontend/src/services/sessionService.ts
- [x] T127 Create voice API service in frontend/src/services/voiceService.ts

### Frontend Components - Audio

- [x] T128 [P] Create VoiceInput component using Web Speech API in frontend/src/components/audio/VoiceInput.tsx
- [x] T129 [P] Create AudioNarration component in frontend/src/components/audio/AudioNarration.tsx
- [x] T130 [P] Create AudioPlayer component in frontend/src/components/audio/AudioPlayer.tsx

### Frontend Components - Learning

- [x] T131 [P] Create SessionOverview component in frontend/src/components/learning/SessionOverview.tsx
- [x] T132 [P] Create BlankExplainer component in frontend/src/components/learning/BlankExplainer.tsx
- [x] T133 [P] Create MiniGameMatching component in frontend/src/components/learning/MiniGameMatching.tsx
- [x] T134 [P] Create MiniGameFillIn component in frontend/src/components/learning/MiniGameFillIn.tsx
- [x] T135 [P] Create MiniGameMultipleChoice component in frontend/src/components/learning/MiniGameMultipleChoice.tsx
- [x] T136 [P] Create WordExamples component in frontend/src/components/learning/WordExamples.tsx
- [x] T137 [P] Create SessionFeedback component in frontend/src/components/learning/SessionFeedback.tsx
- [x] T138 Create learning session page in frontend/src/pages/libber/LearningSession.tsx
- [x] T139 Create session completion page in frontend/src/pages/libber/SessionComplete.tsx

### Integration

- [ ] T140 [US3] Integrate voice input with Deepgram transcription
- [ ] T141 [US3] Implement learning activity progression flow with relational blank support
- [ ] T142 [US3] Add word submission with soft validation hints for relational blanks (show warnings but allow submission)
- [ ] T143 [US3] Implement session completion with feedback
- [ ] T143a [US3] Implement GET /api/v1/libbers/{id}/activities endpoint for learning analytics in backend/src/api/v1/sessions.py
- [ ] T143b [US3] Implement GET /api/v1/sessions/{id}/performance endpoint returning accuracy, time, completion rates in backend/src/api/v1/sessions.py
- [ ] T143c [US3] Create LibberPerformance analytics component showing progress over time in frontend/src/components/learning/LibberPerformance.tsx
- [ ] T143d [US3] Add performance dashboard to Uncle Mat review interface in frontend/src/pages/uncle-mat/ReviewSubmissions.tsx

**Checkpoint**: Libbers can complete educational learning sessions with voice/text input, Uncle Mats can view learning analytics

---

## Phase 6: User Story 4 - Libber Views AI-Generated Video (Priority: P4)

**Goal**: Generate personalized AI cartoon videos for each Libber's word submissions and enable viewing

**Independent Test**: After Libber completes session, video generates within 5 minutes, Libber receives notification, can view their personalized cartoon

### Backend Models & Database

- [x] T144 Create Video model in backend/src/models/video.py
- [x] T145 Create database migration for Video table in backend/alembic/versions/005_videos.py
- [x] T146 Define VideoGenerationStatus enum in backend/src/models/enums.py

### Backend Services & Workers

- [x] T147 Implement Runway Gen-3 video client in backend/src/integrations/runway_client.py
- [x] T148 Create video prompt generator in backend/src/services/video_prompt_service.py
- [x] T149 Create video generation orchestrator in backend/src/services/video_service.py
- [x] T150 Implement Celery video generation task in backend/src/workers/video_tasks.py
- [x] T151 Create video status polling service in backend/src/services/video_status_service.py
- [x] T152 Implement CloudFront CDN integration in backend/src/integrations/cdn_client.py

### Backend API Endpoints

- [x] T153 Create video schemas in backend/src/schemas/video.py
- [x] T154 Implement GET /api/v1/videos/{id} (get video details) in backend/src/api/v1/videos.py
- [x] T155 Implement GET /api/v1/videos/{id}/status (check generation status) in backend/src/api/v1/videos.py
- [x] T156 Implement GET /api/v1/libbers/videos (list Libber's videos) in backend/src/api/v1/videos.py
- [x] T157 Implement webhook handler for video generation completion in backend/src/api/v1/webhooks.py

### Frontend Services & State

- [x] T158 Create video types in shared/types/video.ts
- [x] T159 Create video store in frontend/src/store/videoStore.ts
- [x] T160 Create video API service in frontend/src/services/videoService.ts

### Frontend Components

- [x] T161 [P] Create VideoPlayer component in frontend/src/components/story/VideoPlayer.tsx
- [x] T162 [P] Create VideoGenerationProgress component in frontend/src/components/story/VideoGenerationProgress.tsx
- [x] T163 [P] Create VideoGallery component in frontend/src/components/story/VideoGallery.tsx
- [x] T164 Create video viewer page in frontend/src/pages/libber/ViewVideo.tsx
- [x] T165 Create Libber videos gallery page in frontend/src/pages/libber/MyVideos.tsx

### Integration

- [x] T166 [US4] Trigger video generation after word submission
- [x] T167 [US4] Implement video generation status polling
- [x] T168 [US4] Send notification when video ready
- [x] T169 [US4] Enable video playback with CDN delivery

**Checkpoint**: Libbers receive and view personalized AI-generated videos of their contributions

---

## Phase 7: User Story 5 - Uncle Mat Selects Final Words & Feedback (Priority: P5)

**Goal**: Enable Uncle Mats to review all submissions, select final words, optionally combine versions, and send feedback to Libbers

**Independent Test**: Uncle Mat views all Libber submissions with videos, selects final word(s), optionally combines submissions, sends personalized feedback messages

### Backend Models & Database

- [ ] T170 Create FeedbackMessage model in backend/src/models/feedback_message.py
- [ ] T171 Create database migration for FeedbackMessage table in backend/alembic/versions/006_feedback.py
- [ ] T172 Define EncouragementType enum in backend/src/models/enums.py

### Backend Services

- [ ] T173 Create submission review service in backend/src/services/review_service.py
- [ ] T174 Implement final word selection service in backend/src/services/selection_service.py
- [ ] T175 Create submission combination service in backend/src/services/combination_service.py
- [ ] T176 Implement feedback message service in backend/src/services/feedback_service.py

### Backend API Endpoints

- [ ] T177 Create feedback schemas in backend/src/schemas/feedback.py
- [ ] T178 Implement GET /api/v1/madlibs/{id}/submissions (get all submissions) in backend/src/api/v1/submissions.py
- [ ] T179 Implement GET /api/v1/blanks/{id}/submissions (get submissions for blank) in backend/src/api/v1/submissions.py
- [ ] T180 Implement POST /api/v1/blanks/{id}/select (select final word) in backend/src/api/v1/submissions.py
- [ ] T181 Implement POST /api/v1/blanks/{id}/combine (combine submissions) in backend/src/api/v1/submissions.py
- [ ] T182 Implement POST /api/v1/submissions/{id}/feedback (send feedback) in backend/src/api/v1/feedback.py
- [ ] T183 Implement GET /api/v1/libbers/feedback (get Libber's feedback) in backend/src/api/v1/feedback.py

### Frontend Services & State

- [ ] T184 Create feedback types in shared/types/feedback.ts
- [ ] T185 Create review store in frontend/src/store/reviewStore.ts
- [ ] T186 Create submission API service in frontend/src/services/submissionService.ts
- [ ] T187 Create feedback API service in frontend/src/services/feedbackService.ts

### Frontend Components

- [ ] T188 [P] Create SubmissionReview component in frontend/src/components/story/SubmissionReview.tsx
- [ ] T189 [P] Create SubmissionComparison component in frontend/src/components/story/SubmissionComparison.tsx
- [ ] T190 [P] Create FeedbackForm component in frontend/src/components/story/FeedbackForm.tsx
- [ ] T191 [P] Create FeedbackMessage component in frontend/src/components/story/FeedbackMessage.tsx
- [ ] T192 Create review submissions page in frontend/src/pages/uncle-mat/ReviewSubmissions.tsx
- [ ] T193 Create Libber feedback inbox page in frontend/src/pages/libber/Feedback.tsx

### Integration

- [ ] T194 [US5] Implement submission review workflow with video playback
- [ ] T195 [US5] Add final word selection and blank finalization
- [ ] T196 [US5] Implement custom word input for Uncle Mat to create combined/edited submissions
- [ ] T196a [US5] Extend video prompt service to handle Uncle Mat custom words in backend/src/services/video_prompt_service.py
- [ ] T196b [US5] Implement custom word video generation in Celery task in backend/src/workers/video_tasks.py
- [ ] T196c [US5] Create CustomWordInput component with preview in frontend/src/components/story/CustomWordInput.tsx
- [ ] T196d [US5] Add POST /api/v1/blanks/{id}/custom endpoint for Uncle Mat custom words in backend/src/api/v1/submissions.py
- [ ] T197 [US5] Enable feedback messaging to Libbers

**Checkpoint**: Uncle Mats can curate final story, create custom words, and provide personalized feedback to Libbers

---

## Phase 8: User Story 6 - Uncle Mat Assembles Final Story Book (Priority: P6)

**Goal**: Enable Uncle Mats to assemble complete story book with video clips, AI-generated images, and narration

**Independent Test**: Uncle Mat arranges finalized videos, adds transition images, records/generates narration, produces final story book

### Backend Models & Database

- [ ] T198 Create StoryBook model in backend/src/models/storybook.py
- [ ] T199 Create StoryBookAsset model in backend/src/models/storybook_asset.py
- [ ] T200 Create database migration for StoryBook tables in backend/alembic/versions/007_storybooks.py
- [ ] T201 Define AssetType, NarrationType, StoryBookStatus enums in backend/src/models/enums.py

### Backend Services & Workers

- [ ] T202 Implement DALL-E image generation client in backend/src/integrations/dalle_client.py
- [ ] T203 Implement ElevenLabs TTS client in backend/src/integrations/elevenlabs_client.py
- [ ] T204 Create transition image generator in backend/src/services/image_service.py
- [ ] T205 Create audio narration service in backend/src/services/narration_service.py
- [ ] T206 Implement storybook assembly service in backend/src/services/storybook_service.py
- [ ] T207 Create timeline synchronization service in backend/src/services/timeline_service.py
- [ ] T208 Implement Celery storybook assembly task in backend/src/workers/storybook_tasks.py

### Backend API Endpoints

- [ ] T209 Create storybook schemas in backend/src/schemas/storybook.py
- [ ] T210 Create asset schemas in backend/src/schemas/asset.py
- [ ] T211 Implement POST /api/v1/madlibs/{id}/storybook (create storybook) in backend/src/api/v1/storybooks.py
- [ ] T212 Implement GET /api/v1/storybooks/{id} (get storybook) in backend/src/api/v1/storybooks.py
- [ ] T213 Implement PUT /api/v1/storybooks/{id}/timeline (update timeline) in backend/src/api/v1/storybooks.py
- [ ] T214 Implement POST /api/v1/storybooks/{id}/images (generate transition image) in backend/src/api/v1/storybooks.py
- [ ] T215 Implement POST /api/v1/storybooks/{id}/narration (upload/generate narration) in backend/src/api/v1/storybooks.py
- [ ] T216 Implement POST /api/v1/storybooks/{id}/publish (publish storybook) in backend/src/api/v1/storybooks.py

### Frontend Services & State

- [ ] T217 Create storybook types in shared/types/storybook.ts
- [ ] T218 Create asset types in shared/types/asset.ts
- [ ] T219 Create storybook store in frontend/src/store/storybookStore.ts
- [ ] T220 Create storybook API service in frontend/src/services/storybookService.ts

### Frontend Components

- [ ] T221 [P] Create TimelineEditor component in frontend/src/components/story/TimelineEditor.tsx
- [ ] T222 [P] Create AssetLibrary component in frontend/src/components/story/AssetLibrary.tsx
- [ ] T223 [P] Create ImageGenerator component in frontend/src/components/story/ImageGenerator.tsx
- [ ] T224 [P] Create AudioRecorder component in frontend/src/components/audio/AudioRecorder.tsx
- [ ] T225 [P] Create TTSGenerator component in frontend/src/components/audio/TTSGenerator.tsx
- [ ] T226 [P] Create StoryBookPreview component in frontend/src/components/story/StoryBookPreview.tsx
- [ ] T227 Create storybook assembly page in frontend/src/pages/uncle-mat/AssembleStoryBook.tsx

### Integration

- [ ] T228 [US6] Implement timeline editing with drag-and-drop
- [ ] T229 [US6] Add AI image generation for transitions
- [ ] T230 [US6] Integrate audio recording and TTS generation
- [ ] T231 [US6] Implement timeline synchronization with audio
- [ ] T232 [US6] Enable storybook preview and publishing

**Checkpoint**: Uncle Mats can create complete digital story books with multimedia assets

---

## Phase 9: User Story 7 - Libbers View Final Story Book (Priority: P7)

**Goal**: Enable Libbers to view published story books and see their contributions highlighted

**Independent Test**: Libber receives notification of completed story book, can view full book, sees their contributions marked

### Backend API Endpoints

- [ ] T233 Implement GET /api/v1/libbers/storybooks (list available storybooks) in backend/src/api/v1/storybooks.py
- [ ] T234 Implement GET /api/v1/storybooks/{id}/contributions/{libber_id} (get Libber's contributions) in backend/src/api/v1/storybooks.py

### Frontend Components

- [ ] T235 [P] Create StoryBookViewer component in frontend/src/components/story/StoryBookViewer.tsx
- [ ] T236 [P] Create ContributionHighlight component in frontend/src/components/story/ContributionHighlight.tsx
- [ ] T237 Create story book viewer page in frontend/src/pages/libber/ViewStoryBook.tsx
- [ ] T238 Create Libber storybooks library page in frontend/src/pages/libber/MyStoryBooks.tsx

### Integration

- [ ] T239 [US7] Implement storybook playback with contribution markers
- [ ] T240 [US7] Add contribution highlighting during playback
- [ ] T241 [US7] Send completion notifications to all Libbers

**Checkpoint**: Libbers can view and enjoy completed story books with their contributions

---

## Phase 10: Polish & Cross-Cutting Concerns

**Purpose**: Features that span multiple user stories and final polish

### Notifications System

- [ ] T242 Create Notification model in backend/src/models/notification.py
- [ ] T243 Create database migration for Notification table in backend/alembic/versions/008_notifications.py
- [ ] T244 Define NotificationType and NotificationChannel enums in backend/src/models/enums.py
- [ ] T245 Implement notification service in backend/src/services/notification_service.py
- [ ] T246 Implement push notification client in backend/src/integrations/push_client.py
- [ ] T247 Create notification schemas in backend/src/schemas/notification.py
- [ ] T248 Implement GET /api/v1/notifications (list notifications) in backend/src/api/v1/notifications.py
- [ ] T249 Implement PUT /api/v1/notifications/{id}/read (mark as read) in backend/src/api/v1/notifications.py
- [ ] T250 Create notification types in shared/types/notification.ts
- [ ] T251 Create notification store in frontend/src/store/notificationStore.ts
- [ ] T252 Create notification API service in frontend/src/services/notificationService.ts
- [ ] T253 [P] Create NotificationBell component in frontend/src/components/common/NotificationBell.tsx
- [ ] T254 [P] Create NotificationList component in frontend/src/components/common/NotificationList.tsx
- [ ] T255 Create notifications page in frontend/src/pages/shared/Notifications.tsx

### Group Management

- [ ] T256 Create group schemas in backend/src/schemas/group.py
- [ ] T257 Implement POST /api/v1/groups (create group) in backend/src/api/v1/groups.py
- [ ] T258 Implement GET /api/v1/groups/{id} (get group details) in backend/src/api/v1/groups.py
- [ ] T259 Implement POST /api/v1/groups/{id}/invite (invite member) in backend/src/api/v1/groups.py
- [ ] T259a Create GroupInvitation model in backend/src/models/group_invitation.py
- [ ] T259b Create database migration for GroupInvitation table in backend/alembic/versions/009_group_invitations.py
- [ ] T259c Implement GET /api/v1/invitations (list pending invitations for current user) in backend/src/api/v1/invitations.py
- [ ] T259d Implement POST /api/v1/invitations/{id}/accept (accept invitation) in backend/src/api/v1/invitations.py
- [ ] T259e Implement POST /api/v1/invitations/{id}/reject (reject invitation) in backend/src/api/v1/invitations.py
- [ ] T259f Send invitation notification when Uncle Mat invites Libber via notification service
- [ ] T260 Implement GET /api/v1/groups (list user's groups) in backend/src/api/v1/groups.py
- [ ] T261 Create group API service in frontend/src/services/groupService.ts
- [ ] T262 [P] Create GroupList component in frontend/src/components/common/GroupList.tsx
- [ ] T263 [P] Create GroupInvite component in frontend/src/components/common/GroupInvite.tsx
- [ ] T263a [P] Create PendingInvitations component for Libbers in frontend/src/components/common/PendingInvitations.tsx
- [ ] T264 Create groups page in frontend/src/pages/shared/Groups.tsx
- [ ] T265 Create group details page in frontend/src/pages/shared/GroupDetails.tsx

### Dashboard & Navigation

- [ ] T266 [P] Create UncleMat Dashboard in frontend/src/pages/uncle-mat/Dashboard.tsx
- [ ] T267 [P] Create Libber Dashboard in frontend/src/pages/libber/Dashboard.tsx
- [ ] T268 [P] Create Navigation component in frontend/src/components/common/Navigation.tsx
- [ ] T269 [P] Create MobileMenu component in frontend/src/components/common/MobileMenu.tsx

### Error Handling & Monitoring

- [ ] T270 [P] Implement frontend error boundary in frontend/src/components/common/ErrorBoundary.tsx
- [ ] T271 [P] Create error logging service in backend/src/services/logging_service.py
- [ ] T272 [P] Setup Sentry integration in backend/src/integrations/sentry_client.py

### Performance Optimization

- [ ] T273 [P] Add database query optimization with indexes per data-model.md
- [ ] T274 [P] Implement React Query caching strategies in frontend/src/services/queryClient.ts
- [ ] T275 [P] Add image lazy loading in frontend components
- [ ] T276 [P] Implement code splitting for route-based chunks in frontend/src/App.tsx

### Security & Content Safety

- [ ] T277 Implement OpenAI moderation API client in backend/src/integrations/openai_moderation_client.py
- [ ] T278 Add CSRF protection to FastAPI in backend/src/middleware/csrf.py
- [ ] T279 Implement request sanitization in backend/src/middleware/sanitize.py
- [ ] T280 Add XSS protection headers in backend/src/middleware/security.py
- [ ] T280a Implement GET /api/v1/moderation/queue endpoint for flagged content in backend/src/api/v1/moderation.py
- [ ] T280b Implement POST /api/v1/submissions/{id}/moderate endpoint (approve/reject) in backend/src/api/v1/moderation.py
- [ ] T280c Create ModerationQueue component for Uncle Mats in frontend/src/components/common/ModerationQueue.tsx
- [ ] T280d Send notification to Uncle Mat when content requires moderation via notification service

### Documentation & Deployment

- [ ] T281 [P] Update API documentation in backend/docs/api.md
- [ ] T282 [P] Create user guide in docs/user-guide.md
- [ ] T283 [P] Document deployment process in docs/deployment.md
- [ ] T284 Create Railway deployment configuration in railway.json
- [ ] T285 Setup environment variables for production in .env.production.example
- [ ] T286 Configure PostgreSQL connection pooling for production
- [ ] T287 Setup CloudFront CDN distribution for static assets
- [ ] T288 Configure Redis caching strategy for production

### Final Testing & Validation

- [ ] T289 Run complete end-to-end user flow testing
- [ ] T290 Validate voice input accuracy meets 90% threshold
- [ ] T291 Confirm video generation completes within 5 minutes
- [ ] T292 Test mobile/tablet responsiveness on multiple devices
- [ ] T293 Verify content moderation flags inappropriate content
- [ ] T294 Validate audio narration clarity for ages 5-10
- [ ] T295 Test concurrent Libber sessions (up to 10)
- [ ] T296 Run quickstart.md validation for new developer onboarding

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Story 1 (Phase 3)**: Depends on Foundational - No dependencies on other stories
- **User Story 2 (Phase 4)**: Depends on Foundational + US1 (needs Story entity)
- **User Story 3 (Phase 5)**: Depends on Foundational + US2 (needs MadLib/Blank entities)
- **User Story 4 (Phase 6)**: Depends on Foundational + US3 (needs WordSubmission entity)
- **User Story 5 (Phase 7)**: Depends on Foundational + US4 (needs Video entity)
- **User Story 6 (Phase 8)**: Depends on Foundational + US5 (needs final word selections)
- **User Story 7 (Phase 9)**: Depends on Foundational + US6 (needs StoryBook entity)
- **Polish (Phase 10)**: Depends on all desired user stories being complete

### Critical Path

```
Setup → Foundational → US1 → US2 → US3 → US4 → US5 → US6 → US7 → Polish
```

### Parallel Opportunities

**Within Phase 1 (Setup)**: T002, T003, T004, T005, T006, T007, T008, T010 can run in parallel

**Within Phase 2 (Foundational)**:
- Database models (T013, T014, T015) can run in parallel
- Frontend foundation tasks (T029-T045) can run in parallel after backend auth is ready
- Shared types (T042-T045) can run in parallel

**User Stories (after Foundational complete)**:
- With single developer: Implement sequentially (US1 → US2 → US3 → US4 → US5 → US6 → US7)
- With multiple developers: US1 can start immediately, then stagger others as dependencies allow

**Within Each User Story**:
- Models marked [P] can run in parallel
- Backend components can run in parallel with frontend components (after shared types defined)
- Independent UI components marked [P] can run in parallel

### Within User Story Dependencies

**User Story 1**: Models → Services → Endpoints → Frontend (Services/State) → Components → Integration

**User Story 2**: Models → Services → Endpoints → Frontend (Services/State) → Components → Integration

**User Story 3**: Models → Services → Endpoints → Frontend (Services/State) → Audio Components [P] + Learning Components [P] → Integration

**User Story 4**: Models → Services/Workers → Endpoints → Frontend (Services/State) → Components → Integration

**User Story 5**: Models → Services → Endpoints → Frontend (Services/State) → Components → Integration

**User Story 6**: Models → Services/Workers → Endpoints → Frontend (Services/State) → Components → Integration

**User Story 7**: API Endpoints → Frontend Components → Integration

---

## Parallel Example: User Story 3

```bash
# Backend models can run in parallel:
T102: Create LearningSession model
T103: Create LearningActivity model
T104: Create WordSubmission model

# After models complete, schemas can run in parallel:
T113: Create session schemas
T114: Create activity schemas
T115: Create submission schemas

# Frontend audio components can run in parallel:
T128: Create VoiceInput component
T129: Create AudioNarration component
T130: Create AudioPlayer component

# Frontend learning components can run in parallel:
T131: Create SessionOverview component
T132: Create BlankExplainer component
T133: Create MiniGameMatching component
T134: Create MiniGameFillIn component
T135: Create MiniGameMultipleChoice component
T136: Create WordExamples component
T137: Create SessionFeedback component
```

---

## Implementation Strategy

### MVP First (User Stories 1-3)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL - blocks all stories)
3. Complete Phase 3: User Story 1 (Story Creation)
4. Complete Phase 4: User Story 2 (Madlibization)
5. Complete Phase 5: User Story 3 (Learning Sessions)
6. **STOP and VALIDATE**: Test complete Uncle Mat → Libber flow
7. Add essential notifications and group management from Phase 10
8. Deploy MVP

**Rationale**: Stories 1-3 create the core educational loop. Uncle Mats can create content, Libbers can learn and submit words. This is the minimum viable product.

### Incremental Delivery (Full Feature Set)

1. MVP (US1-3) → Deploy
2. Add US4 (Video Generation) → Test → Deploy
3. Add US5 (Feedback & Curation) → Test → Deploy
4. Add US6 (Story Book Assembly) → Test → Deploy
5. Add US7 (Story Book Viewing) → Test → Deploy
6. Add Phase 10 (Polish) → Final Deploy

**Rationale**: Each story adds value incrementally. Videos (US4) add engagement, feedback (US5) adds social connection, story books (US6-7) complete the experience.

### Parallel Team Strategy

With 3+ developers after Foundational phase:

- **Developer A**: User Story 1 (backend + frontend)
- **Developer B**: User Story 2 (backend + frontend)
- **Developer C**: Shared infrastructure (notifications, groups from Phase 10)

Once US1-2 complete:
- **Developer A**: User Story 3
- **Developer B**: User Story 4
- **Developer C**: User Story 5

Continue pattern through remaining stories.

---

## Notes

- **[P] markers**: Tasks marked [P] modify different files with no dependencies and can run in parallel
- **[Story] labels**: Map each task to specific user story for traceability (US1-US7)
- **File paths**: All paths are absolute from repository root
- **Independent stories**: Each user story should be testable and deployable independently
- **Checkpoints**: Use checkpoints to validate each story works before proceeding
- **No tests**: Per specification requirements, no test generation tasks included
- **Commit strategy**: Commit after each task or logical group of related tasks
- **Database migrations**: Sequential numbering (001, 002, etc.) ensures proper migration order
- **AI service costs**: Monitor costs closely, especially video generation (Runway Gen-3 ~$0.05/second)
- **Content moderation**: Critical for child safety - must flag inappropriate content before display
- **Voice accuracy**: Target ≥90% transcription accuracy with Deepgram for ages 5-10
- **Mobile-first**: All UI components must be touch-optimized and responsive
- **Audio accessibility**: All instructions and content must have audio narration for Libbers

---

## Estimated Task Count by Phase

- Phase 1 (Setup): 11 tasks
- Phase 2 (Foundational): 34 tasks
- Phase 3 (User Story 1): 33 tasks (+4 for draft management)
- Phase 4 (User Story 2): 30 tasks (+3 for relational blanks)
- Phase 5 (User Story 3): 48 tasks (+4 for analytics)
- Phase 6 (User Story 4): 26 tasks
- Phase 7 (User Story 5): 32 tasks (+4 for custom words)
- Phase 8 (User Story 6): 35 tasks
- Phase 9 (User Story 7): 9 tasks
- Phase 10 (Polish): 64 tasks (+11 for invitations, moderation queue)

**Total: 322 tasks** (+26 tasks from coverage gaps and relational blanks feature)

**MVP (Phases 1-5 + essential Phase 10)**: ~160 tasks
**Full Feature Set**: 322 tasks
