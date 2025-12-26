#!/bin/bash
echo "Stopping Uncle Mad Libs services..."

# Stop Docker services
if command -v docker &> /dev/null; then
    if [ -f "$(dirname "$0")/docker-compose.yml" ]; then
        cd "$(dirname "$0")"
        if command -v docker-compose &> /dev/null; then
            docker-compose down
        else
            docker compose down
        fi
    fi
fi

# Kill any running processes
pkill -f "uvicorn src.main:app"
pkill -f "vite"

echo "All services stopped"
