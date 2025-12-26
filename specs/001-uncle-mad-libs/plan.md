# Implementation Plan: Uncle Mad Libs - Interactive Story Creation Platform

**Branch**: `001-uncle-mad-libs` | **Date**: 2025-12-22 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/001-uncle-mad-libs/spec.md`

**Note**: This template is filled in by the `/speckit.plan` command. See `.specify/templates/commands/plan.md` for the execution workflow.

## Summary

Uncle Mad Libs is a mobile/tablet-first web application enabling collaborative storytelling between adults (Uncle Mats) and children (Libbers) aged 5-10. Uncle Mats create stories using AI-assisted chat, convert them into mad libs with educational blanks, and Libbers fill these blanks through interactive learning sessions with voice input. The system generates AI cartoon videos for each submission, allows Uncle Mats to curate final versions with feedback, and assembles complete digital story books combining videos, images, and narration.

## Technical Context

**Language/Version**:
  - Frontend: TypeScript (latest stable) with React 18+
  - Backend: Python 3.11+ with FastAPI
**Primary Dependencies**:
  - Frontend: React, Chakra UI, Zustand (state), React Query (API), Web Speech API
  - Backend: FastAPI, SQLAlchemy, Celery, anthropic-sdk, openai-sdk, deepgram-sdk
  - AI Services: Anthropic Claude (stories), Deepgram (STT), ElevenLabs (TTS), Runway Gen-3 (video), DALL-E 3 (images)
**Storage**:
  - Database: PostgreSQL with JSONB for story metadata
  - Object Storage: AWS S3 + CloudFront CDN for videos/images/audio
  - Cache: Redis for Celery job queue and session data
**Testing**:
  - Frontend: Vitest (unit), Playwright (E2E)
  - Backend: pytest, pytest-asyncio
**Target Platform**: Web (mobile and tablet browsers), responsive design optimized for touch interfaces, PWA support
**Project Type**: Web application (frontend + backend API)
**Performance Goals**:
  - Voice transcription accuracy ≥90%
  - Video generation complete within 5 minutes
  - Story book load/play within 3 seconds on mobile/tablet
  - Support 10 concurrent Libbers per story
**Constraints**:
  - Mobile/tablet-first UI design (touch-optimized)
  - Audio narration and voice input required (accessibility)
  - Content moderation <1 second AI flagging
  - 99% uptime during 6am-midnight
**Scale/Scope**:
  - MVP: Small family groups (1-2 Uncle Mats, 2-10 Libbers)
  - Stories: ~10-20 blanks per story
  - Sessions: 3 words per session
  - Video clips: 10-30 seconds each
  - 7 major user flows (P1-P7)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

**Status**: N/A - Project constitution not yet defined (`.specify/memory/constitution.md` contains template only)

*Note: Once project principles are established via `/speckit.constitution`, this section will validate the implementation plan against those principles.*

## Project Structure

### Documentation (this feature)

```text
specs/[###-feature]/
├── plan.md              # This file (/speckit.plan command output)
├── research.md          # Phase 0 output (/speckit.plan command)
├── data-model.md        # Phase 1 output (/speckit.plan command)
├── quickstart.md        # Phase 1 output (/speckit.plan command)
├── contracts/           # Phase 1 output (/speckit.plan command)
└── tasks.md             # Phase 2 output (/speckit.tasks command - NOT created by /speckit.plan)
```

### Source Code (repository root)

```text
backend/
├── src/
│   ├── models/              # Data models (User, Group, Story, MadLib, Session, etc.)
│   ├── services/            # Business logic (story generation, madlibization, video gen, etc.)
│   ├── api/                 # REST/GraphQL endpoints
│   ├── integrations/        # External service clients (AI/LLM, TTS, STT, video gen, moderation)
│   └── workers/             # Background jobs (video generation, notifications)
└── tests/
    ├── contract/            # API contract tests
    ├── integration/         # Service integration tests
    └── unit/                # Unit tests

frontend/
├── src/
│   ├── components/          # Reusable UI components
│   │   ├── audio/          # Audio narration, voice input components
│   │   ├── common/         # Buttons, inputs, layouts
│   │   ├── learning/       # Mini-games, educational activities
│   │   └── story/          # Story display, mad lib forms
│   ├── pages/              # Route pages
│   │   ├── uncle-mat/     # Story creation, madlibization, review, assembly
│   │   ├── libber/        # Learning sessions, video viewing
│   │   └── shared/        # Login, groups, story book viewer
│   ├── services/           # API clients, state management
│   ├── hooks/              # Custom React/Vue hooks
│   └── utils/              # Helper functions
└── tests/
    ├── e2e/                # End-to-end tests
    ├── integration/        # Component integration tests
    └── unit/               # Component unit tests

shared/
├── types/                  # Shared TypeScript types
├── schemas/                # Data validation schemas
└── constants/              # Shared constants
```

**Structure Decision**: Web application structure (Option 2) selected due to clear frontend/backend separation. Mobile-first frontend built as responsive web app rather than native mobile, enabling broader device support while maintaining touch-optimized UI. Shared types directory for consistency between frontend and backend TypeScript code.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

**Status**: N/A - No violations (constitution not yet defined)

---

## Planning Artifacts

This implementation plan has been completed through Phase 1. The following artifacts have been generated:

### ✅ Phase 0: Research & Technology Selection

**File**: `research.md` (43KB)

Comprehensive technology stack research and recommendations including:
- Frontend framework selection (React + TypeScript + Chakra UI)
- Backend framework selection (Python + FastAPI)
- AI/ML services evaluation (Claude, Deepgram, ElevenLabs, Runway, DALL-E)
- Infrastructure decisions (PostgreSQL, Redis, AWS S3, Railway)
- Cost analysis (~$47/story, with optimization strategies)
- Deployment strategy (Railway MVP → AWS/GCP scale)

**Key Decisions**:
- **Frontend**: React 18 + TypeScript + Chakra UI + Zustand
- **Backend**: Python 3.11+ + FastAPI + SQLAlchemy + Celery
- **Database**: PostgreSQL with JSONB + Redis cache
- **AI Services**: Claude (stories), Deepgram (STT), ElevenLabs (TTS), Runway (video), DALL-E (images)
- **Deployment**: Railway for MVP, migration path to AWS/GCP

### ✅ Phase 1: Design & API Contracts

#### Data Model (`data-model.md`, 25KB)

Complete database design with 13 core entities:
1. **User** - Role-based access (Uncle Mat / Libber)
2. **Group** - Collaborative story groups
3. **GroupMember** - User-group relationships
4. **Story** - AI-generated narratives with structured elements
5. **MadLib** - Stories with blanks
6. **Blank** - Individual fill-in positions with parts of speech
7. **LearningSession** - Three-word sessions for Libbers
8. **LearningActivity** - Educational mini-games and content
9. **WordSubmission** - Libber word choices with moderation
10. **Video** - AI-generated cartoon clips
11. **FeedbackMessage** - Uncle Mat → Libber communication
12. **StoryBook** - Final assembled digital book
13. **Notification** - Push and in-app notifications

**Includes**:
- Entity relationship diagram (ASCII art)
- Field definitions with validation rules
- JSONB schema examples
- Query optimization patterns
- Migration strategy (3 phases)
- Data retention & privacy notes

#### API Contracts (`contracts/`, 2 files)

**README.md**:
- API overview and authentication
- Common response codes and error formats
- Pagination, rate limiting, webhooks
- Common data types and enums
- OpenAPI 3.0 integration

**stories-api.md** (Priority P1-P2 endpoints):
- Story management (create, retrieve, update, finalize)
- Madlibization workflow (analyze, suggest blanks, approve, submit)
- Real-time updates via SSE
- Business rules and validation
- Rate limits and caching strategy

**Coverage**: Complete API design for User Stories P1 (Story Creation) and P2 (Madlibization)

#### Developer Quickstart (`quickstart.md`, 16KB)

Comprehensive onboarding guide including:
- Environment setup (prerequisites, installation)
- Configuration (environment variables)
- Project structure walkthrough
- Development workflow examples (backend & frontend)
- Common tasks (API endpoints, migrations, tests)
- Debugging tips
- Deployment guide (Railway)
- Resource links

### 📋 Next Steps

The planning phase (Phase 0-1) is now **COMPLETE**. To continue implementation:

1. **Run `/speckit.tasks`** to generate actionable tasks from this plan
2. **Set up development environment** following `quickstart.md`
3. **Implement P1 (Story Creation)** first as foundation
4. **Iterate through P2-P7** user stories sequentially

### 📊 Planning Summary

| Artifact | Status | Size | Purpose |
|----------|--------|------|---------|
| spec.md | ✅ Complete | 27KB | Feature requirements (7 user stories, 57 FRs) |
| plan.md | ✅ Complete | 6KB | This file - implementation plan |
| research.md | ✅ Complete | 43KB | Tech stack research & decisions |
| data-model.md | ✅ Complete | 25KB | Database design (13 entities) |
| quickstart.md | ✅ Complete | 16KB | Developer onboarding guide |
| contracts/ | ✅ Complete | 2 files | API specifications (P1-P2) |
| CLAUDE.md | ✅ Updated | Root | Agent context with tech stack |

**Total Documentation**: ~117KB of planning artifacts

**Ready for**: Task breakdown and implementation (`/speckit.tasks`)
