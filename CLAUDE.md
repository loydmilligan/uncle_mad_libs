# Uncle Mad Libs Development Guidelines

Auto-generated from all feature plans. Last updated: 2025-12-22

## Active Technologies

### Frontend (001-uncle-mad-libs)
- **Language**: TypeScript (latest stable)
- **Framework**: React 18+
- **UI Library**: Chakra UI (mobile-first, accessible components)
- **State Management**: Zustand
- **API Client**: React Query (TanStack Query)
- **Build Tool**: Vite
- **Audio**: Web Speech API (voice input/narration)

### Backend (001-uncle-mad-libs)
- **Language**: Python 3.11+
- **Framework**: FastAPI
- **ORM**: SQLAlchemy
- **Database**: PostgreSQL with JSONB
- **Task Queue**: Celery + Redis
- **API Documentation**: OpenAPI 3.0 (auto-generated)

### AI & External Services
- **LLM**: Anthropic Claude (primary), OpenAI (fallback)
- **Speech-to-Text**: Deepgram + Web Speech API
- **Text-to-Speech**: ElevenLabs + Web Speech API
- **Video Generation**: Runway Gen-3
- **Image Generation**: DALL-E 3
- **Content Moderation**: OpenAI Moderation API + Azure Content Safety

### Infrastructure
- **Object Storage**: AWS S3 + CloudFront CDN
- **Cache**: Redis
- **Deployment**: Railway (MVP) → AWS/GCP (production)

## Project Structure

```text
backend/
├── src/
│   ├── models/              # SQLAlchemy models
│   ├── schemas/             # Pydantic schemas
│   ├── services/            # Business logic
│   ├── api/v1/              # FastAPI routes
│   ├── integrations/        # External service clients
│   └── workers/             # Celery background tasks
└── tests/
    ├── unit/
    ├── integration/
    └── contract/

frontend/
├── src/
│   ├── components/          # React components
│   │   ├── audio/          # Voice & narration
│   │   ├── learning/       # Educational mini-games
│   │   └── story/          # Story creation/viewing
│   ├── pages/              # Route pages
│   │   ├── uncle-mat/     # Adult user flows
│   │   ├── libber/        # Child user flows
│   │   └── shared/        # Shared pages
│   ├── services/           # API clients, stores
│   ├── hooks/              # Custom React hooks
│   └── types/              # TypeScript types
└── tests/
    ├── unit/
    ├── integration/
    └── e2e/                # Playwright tests

shared/
├── types/                  # Shared TypeScript types
└── schemas/                # Shared validation schemas

specs/
└── 001-uncle-mad-libs/
    ├── spec.md            # Feature requirements
    ├── plan.md            # Implementation plan
    ├── research.md        # Tech stack research
    ├── data-model.md      # Database design
    ├── quickstart.md      # Developer guide
    └── contracts/         # API specifications
```

## Commands

### Development

```bash
# Backend
cd backend
source venv/bin/activate
uvicorn src.main:app --reload --port 8000

# Celery worker
celery -A src.workers.celery_app worker --loglevel=info

# Frontend
cd frontend
npm run dev

# Database migrations
alembic upgrade head
alembic revision -m "description"
```

### Testing

```bash
# Backend tests
pytest tests/unit -v
pytest tests/integration -v

# Frontend tests
npm run test
npm run test:e2e
```

## Code Style

### Python (Backend)
- **Formatter**: Black (line length 100)
- **Linter**: Ruff
- **Type Checking**: mypy (strict mode)
- **Imports**: isort
- **Docstrings**: Google style

### TypeScript (Frontend)
- **Formatter**: Prettier
- **Linter**: ESLint
- **Style Guide**: Airbnb TypeScript
- **Component Naming**: PascalCase for components, camelCase for utilities
- **File Naming**: PascalCase for components (.tsx), camelCase for utilities (.ts)

### Git Commit Messages
- Format: `type(scope): message`
- Types: `feat`, `fix`, `docs`, `test`, `refactor`, `chore`
- Examples:
  - `feat(stories): add AI story generation endpoint`
  - `fix(audio): resolve voice input on iOS Safari`
  - `test(sessions): add learning session E2E tests`

## Development Priorities

### Phase 1 (MVP Core - P1-P3)
1. **P1**: Uncle Mat story creation with AI chat
2. **P2**: Madlibization workflow with AI blank suggestions
3. **P3**: Libber learning sessions with voice input

### Key Constraints
- Mobile/tablet-first UI (touch-optimized)
- Target age: 5-10 years (optimize for 8-10)
- Voice transcription accuracy ≥90%
- Video generation within 5 minutes
- Content moderation <1 second

### Performance Goals
- Story book load/play within 3 seconds on mobile
- Support 10 concurrent Libbers per story
- 99% uptime during 6am-midnight

## Recent Changes

- 2025-12-22: Initial feature (001-uncle-mad-libs) planned
- Tech stack researched and selected
- Data model designed (13 core entities)
- API contracts defined for stories domain

<!-- MANUAL ADDITIONS START -->
<!-- MANUAL ADDITIONS END -->
