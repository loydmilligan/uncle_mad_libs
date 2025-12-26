#!/bin/bash
set -euo pipefail

PROJECT_ROOT="$(cd "$(dirname "$0")" && pwd)"
pushd "$PROJECT_ROOT" >/dev/null

# Ensure Docker services are up if docker compose is available
if command -v docker-compose &> /dev/null; then
    docker-compose up -d
elif docker compose version &> /dev/null; then
    docker compose up -d
fi

popd >/dev/null

cd "$PROJECT_ROOT/backend"
echo "Starting Uncle Mad Libs Backend API..."
poetry run uvicorn src.main:app --reload --port 8000
