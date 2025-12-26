#!/bin/bash
PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "Starting Uncle Mad Libs Development Environment..."
echo ""

# Start Docker services if available
run_compose_cmd() {
    if docker compose version &> /dev/null; then
        docker compose "$@"
    elif command -v docker-compose &> /dev/null; then
        docker-compose "$@"
    else
        echo "Docker is available but docker compose plugin is missing." >&2
        echo "Please install docker-compose or enable the Docker Compose plugin." >&2
        return 1
    fi
}

if command -v docker &> /dev/null; then
    if [ -f "$PROJECT_ROOT/docker-compose.yml" ]; then
        echo "Starting Docker services..."
        pushd "$PROJECT_ROOT" >/dev/null
        if ! run_compose_cmd up -d; then
            popd >/dev/null
            exit 1
        fi
        popd >/dev/null
        sleep 3
    fi
fi

# Start backend in background
echo "Starting backend..."
"$PROJECT_ROOT/start-backend.sh" &
BACKEND_PID=$!

# Wait a bit for backend to start
sleep 3

# Start frontend in foreground
echo "Starting frontend..."
"$PROJECT_ROOT/start-frontend.sh"

# When frontend exits, kill backend
kill $BACKEND_PID
