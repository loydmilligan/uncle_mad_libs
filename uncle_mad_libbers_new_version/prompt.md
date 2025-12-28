## Uncle Mad Libbers – Rebuild Prompt

You are implementing a fresh version of “Uncle Mad Libbers,” rebuilt from scratch with a lean foundation and deliberate phases. The goal is to keep every slice independently testable while preserving runway for richer features (madlibization, learning sessions, video generation, ntfy notifications, etc.).

### Core Principles
- **Monorepo structure**: `backend/` (FastAPI + SQLAlchemy + PostgreSQL), `frontend/` (React 18 + TypeScript + Chakra UI + React Query), `shared/` (TypeScript types generated from backend OpenAPI when possible).
- **Lightweight infra**: skip Celery/Redis until needed; FastAPI handlers + optional background tasks only. Prepare to integrate self-hosted ntfy for notifications later but do not build it now.
- **Authentication**: straightforward email/password auth with bcrypt + JWT refresh tokens (or equivalent hosted auth). Support `UNCLE_MAT` and `LIBBER` roles, with users belonging to groups.
- **AI interactions**: route every AI call through OpenRouter. Provide a secure Settings screen so Uncle Mats can store an encrypted OpenRouter API key and choose per-interaction models (story chat, metadata parser, moderation fallback, etc.).
- **Quality bar**: strict typing, lint/format hooks, unit + integration tests, and a short manual QA script per phase. Update README/QUICKSTART snippets whenever commands or env vars change.

### Incremental Delivery Plan
Complete each phase fully (backend + frontend + shared + tests + manual QA notes) before moving on.

#### Phase 1 – Auth, Groups, Purpose-Driven Story Chat
- **Backend**
  - Models: `User`, `Group`, `GroupMember`, `Story`, `ChatSession`, `ChatMessage`.
  - Endpoints: register/login/refresh, CRUD for groups, invite/accept membership, create chat session for a story draft, send/receive chat messages, finalize story text (store `title`, `story_text`, optional `story_elements` JSON).
  - Integration: OpenRouter client honoring stored API key + selected `story_chat` model.
  - Settings API: allow Uncle Mats to save encrypted OpenRouter key and model preferences.
- **Frontend**
  - Auth pages, group dashboard (create group, invite link/token, accept invitation).
  - Settings screen for OpenRouter credentials/models.
  - Story workspace with tabs: AI chat (history + composer), running summary sidebar, finalize button, autosave draft after each assistant response.
- **Testing**
  - Backend unit tests for auth/group/chat services, integration test for OpenRouter requests (mock by default).
  - Frontend unit tests for forms and a Playwright smoke test covering login → group creation → chat → finalize story.

#### Phase 2 – Deliberate Metadata Parsing
- **Goal**: keep chat simple but add an explicit “parse story for metadata” action needed before madlibization.
- **Backend**
  - Endpoint `POST /stories/{id}/metadata` that takes finalized story text, calls OpenRouter (`metadata_parser` model) with a strict JSON schema, validates via Pydantic, and stores result in `story.story_elements`.
  - Schema captures: characters (name, role, defining trait, description), setting (place, time, atmosphere), plot (beginning/middle/end), moral, style, themes. Reject or re-run when fields missing.
- **Frontend**
  - “Generate Metadata” button on the story page; show progress, allow retries, surface validation errors.
  - Metadata editor (accordion form) so Uncle Mat can adjust parsed results before saving.
- **Testing**
  - Backend parser prompt + validation tests; ensure only finalized stories can request metadata.
  - Frontend tests for metadata form logic and an e2e test that generates & edits metadata.

#### Phase 3 – Archetype Library Bootstrap
- Seed a lightweight archetype library (JSON or table) with at least these 10 entries:
  1. Little Red Riding Hood
  2. Three Little Pigs
  3. Jack and the Beanstalk
  4. Hansel and Gretel
  5. Cinderella
  6. The Tortoise and the Hare
  7. The Boy Who Cried Wolf
  8. The Fisherman and His Wife
  9. Stone Soup
  10. The Lion and the Mouse
- Each archetype includes: `id`, `title`, `premise`, `default_characters` (name, archetype_role, personality hook), `default_setting`, `default_moral`, `suggested_themes`, `plot_beats`, and sample blank seeds (e.g., “hero_adjective”, “forest_creature”) to tee up future madlib work.
- **Backend**
  - Endpoint to list archetypes and attach one to a chat session.
  - Prompt builder: when an archetype is selected, pass its structured data as guidance while emphasizing user inputs take precedence.
- **Frontend**
  - Let story creators pick an archetype or choose “Custom / Off-book”.
  - Display archetype summary and how it influences the chat.
- **Testing**
  - Prompt builder snapshot tests and flow tests verifying archetype choice propagates to story records.

### Prompting & Validation Guidelines
- Story chat prompt must always:
  - Confirm characters (names, roles, defining traits).
  - Ensure a clear beginning, middle, and end.
  - Ask for intended moral/lesson and style before finalizing.
- Metadata parser prompt must demand strict JSON output; include an example payload and reject if required keys missing.
- Archetype-aware prompt should instruct: “Use archetype X for structure only. User overrides are paramount.”
- Encrypt stored API keys (e.g., server-side Fernet) and never log them. Provide configuration to manage allowed OpenRouter models per interaction type.

### Manual QA Expectations
For each phase, document steps to:
1. Register/login.
2. Create/join group.
3. Configure OpenRouter settings.
4. Run AI chat, finalize story.
5. (Phase 2+) Generate metadata, edit fields.
6. (Phase 3+) Create story using an archetype and confirm the prompt references it.

Later phases (madlibization, learning sessions, video/audio workflows, ntfy notifications) must plug into the `story_elements` generated in Phase 2 and use the archetype hooks, but they are out of scope until explicitly scheduled.
