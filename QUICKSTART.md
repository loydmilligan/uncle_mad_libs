# Uncle Mad Libs - Quick Start Guide

Get your development environment up and running in minutes!

## Prerequisites

Before running the setup script, make sure you have:

- **Node.js 18+** - [Download](https://nodejs.org/)
- **Python 3.11+** - [Download](https://www.python.org/)
- **Docker** (recommended) - [Download](https://www.docker.com/)
- **Git** - [Download](https://git-scm.com/)

## Quick Setup

### Option 1: Automated Setup (Recommended)

Run the automated setup script:

```bash
chmod +x setup.sh
./setup.sh
```

The script will:
1. Check all prerequisites
2. Set up Docker services (PostgreSQL + Redis)
3. Install backend dependencies
4. Install frontend dependencies
5. Run database migrations
6. Create startup scripts

### Option 2: Manual Setup

<details>
<summary>Click to expand manual setup instructions</summary>

#### 1. Setup Database Services

```bash
# Start PostgreSQL and Redis
docker compose up -d

# Verify services are running
docker ps
```

#### 2. Setup Backend

```bash
cd backend

# Install Poetry if needed
curl -sSL https://install.python-poetry.org | python3 -

# Install dependencies
poetry install

# Copy environment template
cp .env.example .env

# Edit .env and add your API keys
nano .env  # or your preferred editor

# Run migrations
poetry run alembic upgrade head
```

#### 3. Setup Frontend

```bash
cd frontend

# Install dependencies
npm install

# Copy environment template (if exists)
cp .env.example .env  # Optional
```

</details>

## Configuration

### Required API Keys

Edit `backend/.env` and add your API keys:

```bash
# Voice Transcription (Required for voice input)
DEEPGRAM_API_KEY=your-deepgram-api-key

# AI Story Generation (Required for story creation)
ANTHROPIC_API_KEY=your-anthropic-api-key

# Optional: Alternative AI provider
OPENAI_API_KEY=your-openai-api-key

# Optional: Media storage
AWS_ACCESS_KEY_ID=your-aws-access-key
AWS_SECRET_ACCESS_KEY=your-aws-secret-key
```

### Getting API Keys

- **Deepgram**: [Sign up](https://deepgram.com/) for speech-to-text API
- **Anthropic**: [Get API key](https://console.anthropic.com/) for Claude AI
- **OpenAI** (optional): [Get API key](https://platform.openai.com/)
- **AWS** (optional): [AWS Console](https://aws.amazon.com/)

## Running the Application

### Start Everything

```bash
./start-all.sh
```

This starts:
- Docker services (PostgreSQL + Redis)
- Backend API (port 8000)
- Frontend dev server (port 5173)

### Start Services Individually

```bash
# Backend only
./start-backend.sh

# Frontend only
./start-frontend.sh

# Docker services only
docker compose up -d
```

### Stop Everything

```bash
./stop-all.sh
```

## Access Points

Once running, access the application at:

- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:8000
- **API Documentation**: http://localhost:8000/docs
- **Health Check**: http://localhost:8000/health

## Verify Installation

### 1. Check Backend

```bash
curl http://localhost:8000/health
```

Expected response:
```json
{"status":"healthy","service":"uncle-mad-libs-api"}
```

### 2. Check API Documentation

Open http://localhost:8000/docs in your browser to see the interactive API documentation.

### 3. Check Frontend

Open http://localhost:5173 in your browser to see the application.

## Development Workflow

### Backend Development

```bash
cd backend

# Run tests
poetry run pytest

# Format code
poetry run black src/

# Lint code
poetry run ruff src/

# Type check
poetry run mypy src/

# Create new migration
poetry run alembic revision --autogenerate -m "description"

# Apply migrations
poetry run alembic upgrade head
```

### Frontend Development

```bash
cd frontend

# Run tests
npm test

# Lint code
npm run lint

# Format code
npm run format

# Build for production
npm run build

# Preview production build
npm run preview
```

## Common Issues

### Port Already in Use

If ports 5173, 8000, 5432, or 6379 are already in use:

```bash
# Find and kill processes using these ports
lsof -ti:5173 | xargs kill
lsof -ti:8000 | xargs kill
```

Or change the ports in:
- Frontend: `frontend/vite.config.ts`
- Backend: `./start-backend.sh` (change --port flag)

### Database Connection Error

Make sure Docker services are running:

```bash
docker compose ps
```

If not running:

```bash
docker compose up -d
```

### Poetry Not Found

Add Poetry to your PATH:

```bash
export PATH="$HOME/.local/bin:$PATH"
```

Or install Poetry:

```bash
curl -sSL https://install.python-poetry.org | python3 -
```

### Module Not Found Errors

Reinstall dependencies:

```bash
# Backend
cd backend
poetry install

# Frontend
cd frontend
rm -rf node_modules package-lock.json
npm install
```

## Project Structure

```
uncle_mad_libs/
├── backend/              # FastAPI backend
│   ├── src/
│   │   ├── api/         # API endpoints
│   │   ├── models/      # Database models
│   │   ├── services/    # Business logic
│   │   └── main.py      # App entry point
│   ├── tests/           # Backend tests
│   └── alembic/         # Database migrations
│
├── frontend/            # React frontend
│   ├── src/
│   │   ├── components/  # React components
│   │   ├── pages/       # Page components
│   │   ├── services/    # API services
│   │   └── store/       # State management
│   └── public/          # Static assets
│
├── shared/              # Shared types/constants
│   └── types/           # TypeScript types
│
├── docker-compose.yml   # Docker services
├── setup.sh            # Automated setup
├── start-all.sh        # Start everything
├── stop-all.sh         # Stop everything
└── QUICKSTART.md       # This file
```

## Next Steps

1. **Create a test user**: Use the API docs at http://localhost:8000/docs to create users
2. **Explore the learning flow**: Navigate to the Libber dashboard
3. **Test voice input**: Make sure you have a Deepgram API key configured
4. **Review analytics**: Check the Uncle Mat performance dashboard

## Need Help?

- **API Documentation**: http://localhost:8000/docs
- **Project README**: See README.md for detailed information
- **Tasks**: See `specs/001-uncle-mad-libs/tasks.md` for implementation status

## Feature Highlights

### Implemented Features (Phase 5)

- ✅ Learning session management
- ✅ Voice and text word submission
- ✅ Mini-games (Matching, Fill-in, Multiple Choice)
- ✅ Performance tracking and analytics
- ✅ Session completion with feedback
- ✅ Uncle Mat review dashboard
- ✅ Audio narration and playback

### Coming Soon

- Story finalization workflow
- Media generation (images, video)
- Story sharing and publishing
- Advanced analytics and insights

---

**Happy coding! 🎉**
