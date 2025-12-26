#!/bin/bash
echo "Stopping Uncle Mad Libs services..."

# Stop Docker services
if command -v docker &> /dev/null; then
    if [ -f "$(dirname "$0")/docker-compose.yml" ]; then
        pushd "$(dirname "$0")" >/dev/null
        if docker compose version &> /dev/null; then
            docker compose down
        elif command -v docker-compose &> /dev/null; then
            docker-compose down
        else
            echo "Docker is available but docker compose plugin is missing." >&2
        fi
        popd >/dev/null
    fi
fi

# Kill any running processes
pkill -f "uvicorn src.main:app"
pkill -f "vite"

echo "All services stopped"
