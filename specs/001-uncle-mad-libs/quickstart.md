# Quickstart Guide: Uncle Mad Libs Development

**Feature**: 001-uncle-mad-libs
**Date**: 2025-12-22
**For**: Developers joining the project

## Overview

This guide helps you set up your development environment and understand the architecture to start contributing to Uncle Mad Libs.

## Prerequisites

- **Node.js** 18+ (for frontend)
- **Python** 3.11+ (for backend)
- **PostgreSQL** 14+ (database)
- **Redis** 7+ (job queue & cache)
- **AWS Account** (for S3 storage during development)
- **API Keys**: Anthropic, Deepgram, ElevenLabs, Runway (for AI services)

## Quick Setup (Local Development)

### 1. Clone and Install

```bash
# Clone repository
git clone <repository-url>
cd uncle_mad_libs

# Backend setup
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
pip install -r requirements-dev.txt

# Frontend setup
cd ../frontend
npm install
```

### 2. Environment Configuration

Create `.env` files in both `backend/` and `frontend/` directories:

**backend/.env**:
```env
# Database
DATABASE_URL=postgresql://postgres:password@localhost:5432/uncle_mad_libs_dev
REDIS_URL=redis://localhost:6379/0

# Security
SECRET_KEY=your-secret-key-change-in-production
JWT_SECRET=your-jwt-secret-change-in-production

# AI Services
ANTHROPIC_API_KEY=sk-ant-...
OPENAI_API_KEY=sk-...
DEEPGRAM_API_KEY=...
ELEVENLABS_API_KEY=...
RUNWAY_API_KEY=...

# AWS
AWS_ACCESS_KEY_ID=...
AWS_SECRET_ACCESS_KEY=...
AWS_S3_BUCKET=uncle-mad-libs-dev
AWS_REGION=us-east-1
AWS_CLOUDFRONT_DOMAIN=...

# Content Moderation
OPENAI_MODERATION_ENABLED=true
AZURE_CONTENT_SAFETY_KEY=...

# App Configuration
ENVIRONMENT=development
DEBUG=true
CORS_ORIGINS=http://localhost:3000,http://localhost:5173
```

**frontend/.env**:
```env
VITE_API_BASE_URL=http://localhost:8000/v1
VITE_ENABLE_MOCK_DATA=false
VITE_ENABLE_VOICE_INPUT=true
```

### 3. Database Setup

```bash
# Start PostgreSQL and Redis (if using Docker)
docker-compose up -d postgres redis

# Create database
createdb uncle_mad_libs_dev

# Run migrations
cd backend
alembic upgrade head

# Seed development data (optional)
python scripts/seed_dev_data.py
```

### 4. Start Development Servers

Terminal 1 - Backend API:
```bash
cd backend
source venv/bin/activate
uvicorn src.main:app --reload --port 8000
```

Terminal 2 - Celery Worker (for background jobs):
```bash
cd backend
source venv/bin/activate
celery -A src.workers.celery_app worker --loglevel=info
```

Terminal 3 - Frontend:
```bash
cd frontend
npm run dev
```

**Access Points**:
- Frontend: http://localhost:5173
- Backend API: http://localhost:8000
- API Docs: http://localhost:8000/docs
- OpenAPI Spec: http://localhost:8000/openapi.json

---

## Project Structure

```
uncle_mad_libs/
├── backend/                 # Python FastAPI backend
│   ├── src/
│   │   ├── models/         # SQLAlchemy models (User, Story, MadLib, etc.)
│   │   ├── schemas/        # Pydantic schemas for API validation
│   │   ├── services/       # Business logic
│   │   │   ├── story_generator.py
│   │   │   ├── madlib_analyzer.py
│   │   │   ├── video_generator.py
│   │   │   └── ...
│   │   ├── api/            # FastAPI route handlers
│   │   │   ├── v1/
│   │   │   │   ├── auth.py
│   │   │   │   ├── stories.py
│   │   │   │   ├── sessions.py
│   │   │   │   └── ...
│   │   │   └── dependencies.py
│   │   ├── integrations/   # External service clients
│   │   │   ├── anthropic_client.py
│   │   │   ├── deepgram_client.py
│   │   │   ├── elevenlabs_client.py
│   │   │   ├── runway_client.py
│   │   │   └── s3_client.py
│   │   ├── workers/        # Celery tasks
│   │   │   ├── celery_app.py
│   │   │   ├── video_tasks.py
│   │   │   └── notification_tasks.py
│   │   ├── database.py     # Database connection
│   │   ├── config.py       # Configuration management
│   │   └── main.py         # FastAPI app entry point
│   ├── tests/
│   │   ├── unit/
│   │   ├── integration/
│   │   └── conftest.py
│   ├── alembic/            # Database migrations
│   ├── requirements.txt
│   └── requirements-dev.txt
│
├── frontend/               # React TypeScript frontend
│   ├── src/
│   │   ├── components/     # Reusable components
│   │   │   ├── audio/     # VoiceInput, AudioNarrator
│   │   │   ├── common/    # Button, Input, Card, etc.
│   │   │   ├── learning/  # MiniGame, PartOfSpeechCard
│   │   │   └── story/     # StoryEditor, BlankSelector
│   │   ├── pages/         # Route pages
│   │   │   ├── uncle-mat/
│   │   │   │   ├── StoryCreation.tsx
│   │   │   │   ├── Madlibization.tsx
│   │   │   │   ├── ReviewSubmissions.tsx
│   │   │   │   └── StoryBookAssembly.tsx
│   │   │   ├── libber/
│   │   │   │   ├── LearningSession.tsx
│   │   │   │   ├── VideoViewer.tsx
│   │   │   │   └── Dashboard.tsx
│   │   │   └── shared/
│   │   │       ├── Login.tsx
│   │   │       ├── Groups.tsx
│   │   │       └── StoryBook.tsx
│   │   ├── services/      # API clients & state
│   │   │   ├── api/
│   │   │   │   ├── stories.ts
│   │   │   │   ├── sessions.ts
│   │   │   │   └── ...
│   │   │   ├── store/     # Zustand stores
│   │   │   │   ├── authStore.ts
│   │   │   │   ├── storyStore.ts
│   │   │   │   └── sessionStore.ts
│   │   │   └── audio/     # Web Audio & Speech APIs
│   │   │       ├── voiceInput.ts
│   │   │       ├── audioNarrator.ts
│   │   │       └── speechRecognition.ts
│   │   ├── hooks/         # Custom React hooks
│   │   │   ├── useVoiceInput.ts
│   │   │   ├── useAudioNarration.ts
│   │   │   ├── useStory.ts
│   │   │   └── useSession.ts
│   │   ├── utils/
│   │   ├── types/         # TypeScript types
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── tests/
│   ├── public/
│   ├── package.json
│   └── vite.config.ts
│
├── shared/                # Shared TypeScript types
│   ├── types/
│   │   ├── user.ts
│   │   ├── story.ts
│   │   ├── madlib.ts
│   │   └── api.ts
│   └── schemas/
│
├── specs/                 # Feature specifications
│   └── 001-uncle-mad-libs/
│       ├── spec.md
│       ├── plan.md
│       ├── research.md
│       ├── data-model.md
│       ├── quickstart.md (this file)
│       └── contracts/
│
└── docker-compose.yml     # Local dev services
```

---

## Development Workflow

### 1. Pick a User Story

Start with **P1 (Uncle Mat Creates Story with AI)** as it's the foundation:
- Read `specs/001-uncle-mad-libs/spec.md` (User Story 1)
- Review acceptance criteria
- Check data model for relevant entities

### 2. Backend Development

**Create a new feature branch**:
```bash
git checkout -b feature/p1-story-creation
```

**Implement the flow**:

1. **Models** (`backend/src/models/story.py`):
```python
from sqlalchemy import Column, String, Enum, JSON, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from .base import BaseModel

class Story(BaseModel):
    __tablename__ = 'stories'

    id = Column(UUID(as_uuid=True), primary_key=True)
    group_id = Column(UUID(as_uuid=True), ForeignKey('groups.id'))
    title = Column(String(100), nullable=False)
    story_type = Column(Enum('fairy_tale', 'moral_story', 'short_story'))
    story_text = Column(String)
    story_elements = Column(JSON)
    status = Column(Enum('draft', 'finalized', 'madlibized'))
    # ... more fields
```

2. **Schemas** (`backend/src/schemas/story.py`):
```python
from pydantic import BaseModel, Field

class StoryCreate(BaseModel):
    group_id: UUID
    title: str = Field(min_length=3, max_length=100)
    story_type: StoryType
    ai_prompt: str
    # ...

class StoryResponse(BaseModel):
    id: UUID
    title: str
    story_text: str
    story_elements: StoryElements
    # ...

    class Config:
        from_attributes = True
```

3. **Service** (`backend/src/services/story_generator.py`):
```python
from src.integrations.anthropic_client import AnthropicClient

class StoryGeneratorService:
    def __init__(self):
        self.claude = AnthropicClient()

    async def generate_story(self, prompt: str, params: dict) -> dict:
        # Call Claude API to generate story
        # Parse response into story_text and story_elements
        # Return structured data
        pass
```

4. **API Route** (`backend/src/api/v1/stories.py`):
```python
from fastapi import APIRouter, Depends
from src.schemas.story import StoryCreate, StoryResponse
from src.services.story_generator import StoryGeneratorService

router = APIRouter(prefix="/stories", tags=["stories"])

@router.post("/", response_model=StoryResponse, status_code=201)
async def create_story(
    story_data: StoryCreate,
    current_user: User = Depends(get_current_uncle_mat),
    story_service: StoryGeneratorService = Depends()
):
    # Validate user is Uncle Mat
    # Generate story with AI
    # Save to database
    # Return response
    pass
```

5. **Tests** (`backend/tests/integration/test_stories.py`):
```python
import pytest
from httpx import AsyncClient

@pytest.mark.asyncio
async def test_create_story(client: AsyncClient, uncle_mat_token):
    response = await client.post(
        "/v1/stories",
        json={
            "group_id": "...",
            "title": "The Brave Fox",
            "story_type": "fairy_tale",
            "ai_prompt": "A story about courage"
        },
        headers={"Authorization": f"Bearer {uncle_mat_token}"}
    )
    assert response.status_code == 201
    data = response.json()
    assert "id" in data
    assert data["title"] == "The Brave Fox"
    assert "story_elements" in data
```

### 3. Frontend Development

**Create UI components**:

1. **API Client** (`frontend/src/services/api/stories.ts`):
```typescript
import axios from 'axios';
import { StoryCreate, Story } from '@/types/story';

export const storiesApi = {
  create: async (data: StoryCreate): Promise<Story> => {
    const response = await axios.post('/stories', data);
    return response.data;
  },
  // ... more methods
};
```

2. **Store** (`frontend/src/services/store/storyStore.ts`):
```typescript
import { create } from 'zustand';
import { Story } from '@/types/story';

interface StoryStore {
  currentStory: Story | null;
  isGenerating: boolean;
  generateStory: (prompt: string) => Promise<void>;
  updateStory: (updates: Partial<Story>) => void;
}

export const useStoryStore = create<StoryStore>((set) => ({
  currentStory: null,
  isGenerating: false,
  generateStory: async (prompt) => {
    set({ isGenerating: true });
    // Call API
    set({ isGenerating: false, currentStory: result });
  },
  // ...
}));
```

3. **Component** (`frontend/src/pages/uncle-mat/StoryCreation.tsx`):
```typescript
import { useState } from 'react';
import { useStoryStore } from '@/services/store/storyStore';
import { Box, Button, Textarea, VStack } from '@chakra-ui/react';

export const StoryCreation = () => {
  const [prompt, setPrompt] = useState('');
  const { generateStory, isGenerating, currentStory } = useStoryStore();

  const handleGenerate = async () => {
    await generateStory(prompt);
  };

  return (
    <VStack spacing={4}>
      <Textarea
        placeholder="Describe your story idea..."
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
      />
      <Button
        onClick={handleGenerate}
        isLoading={isGenerating}
        colorScheme="blue"
      >
        Generate Story
      </Button>
      {currentStory && <StoryPreview story={currentStory} />}
    </VStack>
  );
};
```

4. **Tests** (`frontend/tests/e2e/story-creation.spec.ts`):
```typescript
import { test, expect } from '@playwright/test';

test('Uncle Mat creates a story', async ({ page }) => {
  await page.goto('/uncle-mat/stories/new');

  // Fill in story details
  await page.fill('[data-testid="story-prompt"]', 'A story about courage');
  await page.click('[data-testid="generate-button"]');

  // Wait for generation
  await expect(page.locator('[data-testid="story-preview"]')).toBeVisible();

  // Verify story elements are present
  await expect(page.locator('[data-testid="story-text"]')).toContainText('Once upon');
});
```

---

## Common Tasks

### Adding a New API Endpoint

1. Define Pydantic schema in `backend/src/schemas/`
2. Implement service logic in `backend/src/services/`
3. Create route handler in `backend/src/api/v1/`
4. Add route to main app in `backend/src/main.py`
5. Write integration tests
6. Update OpenAPI docs (automatic with FastAPI)

### Adding External Service Integration

1. Create client class in `backend/src/integrations/<service>_client.py`
2. Add environment variables to `.env`
3. Implement error handling and retries
4. Add service to dependency injection
5. Write unit tests with mocked responses

### Database Migration

```bash
# Create new migration
cd backend
alembic revision -m "Add story_books table"

# Edit generated file in alembic/versions/
# Add upgrade() and downgrade() logic

# Apply migration
alembic upgrade head

# Rollback if needed
alembic downgrade -1
```

### Running Tests

```bash
# Backend unit tests
cd backend
pytest tests/unit -v

# Backend integration tests (requires DB)
pytest tests/integration -v

# Frontend unit tests
cd frontend
npm run test

# Frontend E2E tests
npm run test:e2e

# All tests
npm run test:all
```

---

## Debugging Tips

### Backend

1. **Enable debug logging**:
```python
import logging
logging.basicConfig(level=logging.DEBUG)
```

2. **Use FastAPI's interactive docs**: http://localhost:8000/docs

3. **Inspect database**:
```bash
psql uncle_mad_libs_dev
\dt  # List tables
SELECT * FROM stories;
```

4. **Monitor Celery tasks**:
```bash
celery -A src.workers.celery_app events
```

### Frontend

1. **React DevTools**: Install browser extension

2. **Zustand DevTools**: Already configured in stores

3. **Network inspection**: Browser DevTools → Network tab

4. **Voice input debugging**:
```typescript
// Enable verbose logging
navigator.mediaDevices.getUserMedia({ audio: true })
  .then(stream => {
    console.log('Audio stream:', stream);
    // ...
  });
```

---

## Deployment

See `specs/001-uncle-mad-libs/research.md` for full deployment strategy.

**Quick Deploy to Railway (MVP)**:

```bash
# Install Railway CLI
npm install -g @railway/cli

# Login
railway login

# Deploy backend
cd backend
railway up

# Deploy frontend
cd ../frontend
railway up

# Configure environment variables in Railway dashboard
```

---

## Resources

- **Feature Spec**: `specs/001-uncle-mad-libs/spec.md`
- **Data Model**: `specs/001-uncle-mad-libs/data-model.md`
- **API Contracts**: `specs/001-uncle-mad-libs/contracts/`
- **Research**: `specs/001-uncle-mad-libs/research.md`
- **FastAPI Docs**: https://fastapi.tiangolo.com
- **React Query**: https://tanstack.com/query
- **Chakra UI**: https://chakra-ui.com
- **Anthropic API**: https://docs.anthropic.com
- **Web Speech API**: https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API

---

## Getting Help

- Review the spec: `specs/001-uncle-mad-libs/spec.md`
- Check API contracts: `specs/001-uncle-mad-libs/contracts/`
- Look at test examples in `tests/` directories
- Review research decisions: `specs/001-uncle-mad-libs/research.md`

---

## Next Steps

1. **Set up environment** following Quick Setup above
2. **Read P1 user story** in spec.md
3. **Implement story creation API** (backend)
4. **Build story creation UI** (frontend)
5. **Write tests** for both
6. **Review and iterate**

Welcome to the team! 🚀
