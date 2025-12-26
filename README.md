# Uncle Mad Libs - Interactive Story Creation Platform

A mobile/tablet-first web application enabling collaborative storytelling between adults (Uncle Mats) and children (Libbers) aged 5-10. Features AI-assisted story creation, educational mad libs with 11 blank types including relational word concepts (rhyme, homophone, synonym, antonym), voice input, and AI-generated cartoon videos.

## 🚀 Quick Start

> **⚡ Automated Setup Available!**
>
> For a one-command setup experience, run:
> ```bash
> ./setup.sh
> ```
>
> See [QUICKSTART.md](./QUICKSTART.md) for detailed automated setup instructions.

---

### Manual Setup

#### Prerequisites

- **Python 3.11+** (backend)
- **Node.js 20+** (frontend)
- **Docker & Docker Compose** (local development)
- **Poetry** (Python dependency management)

#### Manual Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd uncle_mad_libs
   ```

2. **Start local services (PostgreSQL & Redis)**
   ```bash
   docker-compose up -d
   ```

3. **Backend setup**
   ```bash
   cd backend
   cp .env.example .env
   # Edit .env with your API keys
   poetry install
   poetry run alembic upgrade head
   ```

4. **Frontend setup**
   ```bash
   cd frontend
   cp .env.example .env
   npm install
   ```

5. **Run development servers**

   Terminal 1 (Backend):
   ```bash
   cd backend
   poetry run uvicorn src.main:app --reload --port 8000
   ```

   Terminal 2 (Celery worker for background jobs):
   ```bash
   cd backend
   poetry run celery -A src.workers.celery_app worker --loglevel=info
   ```

   Terminal 3 (Frontend):
   ```bash
   cd frontend
   npm run dev
   ```

6. **Access the application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:8000
   - API Docs: http://localhost:8000/docs

## 📁 Project Structure

```
uncle_mad_libs/
├── backend/              # Python FastAPI backend
│   ├── src/
│   │   ├── models/      # SQLAlchemy models
│   │   ├── services/    # Business logic
│   │   ├── api/v1/      # FastAPI routes
│   │   ├── integrations/ # External service clients (AI/LLM, TTS, STT, video)
│   │   ├── middleware/  # Auth, CORS, rate limiting
│   │   ├── schemas/     # Pydantic schemas
│   │   ├── utils/       # Helpers
│   │   └── workers/     # Celery background tasks
│   ├── tests/           # Backend tests
│   └── alembic/         # Database migrations
├── frontend/            # React TypeScript frontend
│   ├── src/
│   │   ├── components/  # Reusable UI components
│   │   ├── pages/       # Route pages
│   │   ├── services/    # API clients
│   │   ├── store/       # Zustand state management
│   │   ├── hooks/       # Custom React hooks
│   │   └── theme/       # Chakra UI theme
│   └── tests/           # Frontend tests
├── shared/              # Shared TypeScript types
│   └── types/           # Common type definitions
├── specs/               # Feature specifications and planning
│   └── 001-uncle-mad-libs/
│       ├── spec.md           # Feature requirements
│       ├── plan.md           # Implementation plan
│       ├── data-model.md     # Database design
│       ├── tasks.md          # Task breakdown (322 tasks)
│       ├── quickstart.md     # Developer guide
│       └── contracts/        # API contracts
└── docker-compose.yml   # Local PostgreSQL & Redis
```

## 🛠️ Development

### Code Quality

**Backend (Python)**:
```bash
cd backend
poetry run black .           # Format code
poetry run ruff check .      # Lint code
poetry run mypy src/         # Type check
poetry run pytest            # Run tests
```

**Frontend (TypeScript)**:
```bash
cd frontend
npm run lint                 # ESLint
npm run format               # Prettier
npm run build                # Type check + build
npm run test                 # Run tests
```

### Pre-commit Hooks

Install pre-commit hooks to automatically format and lint on commit:
```bash
pip install pre-commit
pre-commit install
```

### Database Migrations

Create a new migration:
```bash
cd backend
poetry run alembic revision --autogenerate -m "description"
poetry run alembic upgrade head
```

### Running Tests

**Backend**:
```bash
cd backend
poetry run pytest
poetry run pytest --cov=src tests/  # With coverage
```

**Frontend**:
```bash
cd frontend
npm run test:unit          # Unit tests (Vitest)
npm run test:e2e           # E2E tests (Playwright)
```

## 🎯 Tech Stack

### Backend
- **Framework**: FastAPI (Python 3.11+)
- **Database**: PostgreSQL with JSONB, Alembic migrations
- **Cache**: Redis (Celery queue, rate limiting)
- **Background Jobs**: Celery
- **AI/ML Services**:
  - Anthropic Claude (story generation, madlibization)
  - Deepgram (speech-to-text)
  - ElevenLabs (text-to-speech)
  - Runway Gen-3 (AI video generation)
  - DALL-E 3 (AI image generation)
  - OpenAI Moderation API (content safety)

### Frontend
- **Framework**: React 18 + TypeScript
- **UI**: Chakra UI (mobile-first, accessible)
- **State**: Zustand
- **API Client**: TanStack Query (React Query) + Axios
- **Build Tool**: Vite
- **Voice**: Web Speech API

### Infrastructure
- **Object Storage**: AWS S3 + CloudFront CDN
- **Deployment**: Railway (MVP) → AWS/GCP (production)

## 📚 Documentation

- [Feature Specification](./specs/001-uncle-mad-libs/spec.md) - Requirements and user stories
- [Implementation Plan](./specs/001-uncle-mad-libs/plan.md) - Architecture and tech stack
- [Data Model](./specs/001-uncle-mad-libs/data-model.md) - Database design (13 entities)
- [API Contracts](./specs/001-uncle-mad-libs/contracts/) - API endpoints and schemas
- [Developer Quickstart](./specs/001-uncle-mad-libs/quickstart.md) - Detailed development guide
- [Task Breakdown](./specs/001-uncle-mad-libs/tasks.md) - 322 implementation tasks

## 🔑 Key Features

- **7 User Stories** (P1-P7):
  1. Uncle Mat creates stories using AI chat
  2. Uncle Mat converts stories into mad libs with 11 blank types
  3. Libbers complete learning sessions with educational activities
  4. Libbers view AI-generated videos of their contributions
  5. Uncle Mat reviews, selects final words, and provides feedback
  6. Uncle Mat assembles final story book with videos and narration
  7. Libbers view complete story books together

- **11 Blank Types**:
  - Traditional: noun, proper noun, verb, adjective, adverb, interjection, interrogative
  - Relational: homophone, synonym, antonym, rhyme (references other words in story)

- **Educational Focus**: Parts of speech learning, mini-games, progress tracking

- **Voice Interface**: Audio narration and voice input for accessibility

## 🚢 Deployment

See [quickstart.md](./specs/001-uncle-mad-libs/quickstart.md) for detailed deployment instructions to Railway.

## 📝 License

Proprietary - Uncle Mad Libs Team

## 🤝 Contributing

This is a private project. Please contact the team for contribution guidelines.

## 📞 Support

For questions or issues, contact the development team.
