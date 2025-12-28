#!/bin/bash
set -euo pipefail

PROJECT_ROOT="$(cd "$(dirname "$0")" && pwd)"
pushd "$PROJECT_ROOT" >/dev/null

# Ensure Docker services are up if docker compose is available
if docker compose version &> /dev/null; then
    docker compose up -d
elif command -v docker-compose &> /dev/null; then
    docker-compose up -d
fi

popd >/dev/null

cd "$PROJECT_ROOT/backend"
# Unset old environment variables to use .env file values
unset OPENROUTER_API_KEY OPENROUTER_STORY_MODEL 2>/dev/null || true
echo "Starting Uncle Mad Libs Backend API..."
poetry run uvicorn src.main:app --reload --host 0.0.0.0 --port 8000
