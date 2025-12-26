#!/bin/bash

# Uncle Mad Libs - Complete Setup Script
# This script automates the entire development environment setup

set -e  # Exit on error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Project root directory
PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# Print colored messages
print_success() { echo -e "${GREEN}✓ $1${NC}"; }
print_error() { echo -e "${RED}✗ $1${NC}"; }
print_info() { echo -e "${BLUE}ℹ $1${NC}"; }
print_warning() { echo -e "${YELLOW}⚠ $1${NC}"; }

# Print banner
echo ""
echo "╔════════════════════════════════════════════╗"
echo "║   Uncle Mad Libs - Development Setup      ║"
echo "╔════════════════════════════════════════════╗"
echo ""

# Check prerequisites
print_info "Checking prerequisites..."

# Check for required commands
check_command() {
    if ! command -v $1 &> /dev/null; then
        print_error "$1 is not installed. Please install it first."
        return 1
    else
        print_success "$1 is installed"
        return 0
    fi
}

MISSING_DEPS=0

# Check Node.js
if ! check_command node; then
    print_warning "Install Node.js from: https://nodejs.org/"
    MISSING_DEPS=1
fi

# Check npm
if ! check_command npm; then
    print_warning "npm should come with Node.js"
    MISSING_DEPS=1
fi

# Check Python 3.11+
if ! check_command python3; then
    print_warning "Install Python 3.11+ from: https://www.python.org/"
    MISSING_DEPS=1
else
    PYTHON_VERSION=$(python3 --version | cut -d' ' -f2 | cut -d'.' -f1,2)
    if [ "$(echo "$PYTHON_VERSION < 3.11" | bc)" -eq 1 ]; then
        print_warning "Python 3.11+ is required (found $PYTHON_VERSION)"
        MISSING_DEPS=1
    fi
fi

# Check Docker (optional but recommended)
if ! check_command docker; then
    print_warning "Docker is recommended for database setup. Install from: https://docker.com/"
    print_warning "You can also install PostgreSQL and Redis manually."
else
    if ! check_command docker-compose && ! docker compose version &> /dev/null; then
        print_warning "Docker Compose is recommended. Install from: https://docs.docker.com/compose/install/"
    fi
fi

if [ $MISSING_DEPS -eq 1 ]; then
    print_error "Please install missing dependencies before continuing."
    exit 1
fi

echo ""
print_info "All prerequisites satisfied!"
echo ""

# Ask user about setup options
echo "Setup Options:"
echo "1. Full setup (Docker + Backend + Frontend)"
echo "2. Backend only"
echo "3. Frontend only"
echo "4. Skip databases (I'll set them up manually)"
echo ""
read -p "Choose setup option [1-4] (default: 1): " SETUP_OPTION
SETUP_OPTION=${SETUP_OPTION:-1}

# Setup Docker services
setup_docker() {
    print_info "Setting up Docker services (PostgreSQL + Redis)..."

    cd "$PROJECT_ROOT"

    if [ ! -f "docker-compose.yml" ]; then
        print_error "docker-compose.yml not found. Creating one..."
        cat > docker-compose.yml << 'EOF'
version: '3.8'

services:
  postgres:
    image: postgres:15-alpine
    container_name: uncle_mad_libs_postgres
    environment:
      POSTGRES_DB: uncle_mad_libs
      POSTGRES_USER: uncle_mad_libs_user
      POSTGRES_PASSWORD: dev_password_change_in_production
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U uncle_mad_libs_user -d uncle_mad_libs"]
      interval: 10s
      timeout: 5s
      retries: 5

  redis:
    image: redis:7-alpine
    container_name: uncle_mad_libs_redis
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 5s
      retries: 5

volumes:
  postgres_data:
  redis_data:
EOF
    fi

    # Start Docker services
    if command -v docker-compose &> /dev/null; then
        docker-compose up -d
    else
        docker compose up -d
    fi

    print_success "Docker services started"

    # Wait for services to be healthy
    print_info "Waiting for database to be ready..."
    sleep 5

    # Check if postgres is ready
    MAX_RETRIES=30
    RETRY=0
    while [ $RETRY -lt $MAX_RETRIES ]; do
        if docker exec uncle_mad_libs_postgres pg_isready -U uncle_mad_libs_user -d uncle_mad_libs &> /dev/null; then
            print_success "PostgreSQL is ready"
            break
        fi
        RETRY=$((RETRY+1))
        echo -n "."
        sleep 1
    done

    if [ $RETRY -eq $MAX_RETRIES ]; then
        print_error "PostgreSQL failed to start"
        return 1
    fi

    # Check if redis is ready
    if docker exec uncle_mad_libs_redis redis-cli ping &> /dev/null; then
        print_success "Redis is ready"
    else
        print_error "Redis failed to start"
        return 1
    fi
}

# Setup backend
setup_backend() {
    print_info "Setting up backend..."

    cd "$PROJECT_ROOT/backend"

    # Check for Poetry
    if ! command -v poetry &> /dev/null; then
        print_warning "Poetry not found. Installing Poetry..."
        curl -sSL https://install.python-poetry.org | python3 -

        # Add poetry to PATH for current session
        export PATH="$HOME/.local/bin:$PATH"

        if ! command -v poetry &> /dev/null; then
            print_error "Poetry installation failed. Please install manually: https://python-poetry.org/docs/#installation"
            return 1
        fi
    fi

    print_success "Poetry is available"

    # Install dependencies
    print_info "Installing Python dependencies (this may take a few minutes)..."
    poetry install
    print_success "Dependencies installed"

    # Setup environment file
    if [ ! -f ".env" ]; then
        print_info "Creating .env file from template..."
        cp .env.example .env
        print_success "Created .env file"
        print_warning "Remember to add your API keys to backend/.env before running the app!"
    else
        print_info ".env file already exists, skipping..."
    fi

    # Run database migrations
    print_info "Running database migrations..."
    if poetry run alembic upgrade head; then
        print_success "Database migrations completed"
    else
        print_error "Database migrations failed. Make sure PostgreSQL is running."
        return 1
    fi

    print_success "Backend setup complete!"
}

# Setup frontend
setup_frontend() {
    print_info "Setting up frontend..."

    cd "$PROJECT_ROOT/frontend"

    # Install dependencies
    print_info "Installing npm dependencies (this may take a few minutes)..."
    npm install
    print_success "Dependencies installed"

    # Setup environment file if needed
    if [ -f ".env.example" ] && [ ! -f ".env" ]; then
        print_info "Creating .env file from template..."
        cp .env.example .env
        print_success "Created .env file"
    fi

    print_success "Frontend setup complete!"
}

# Create startup scripts
create_startup_scripts() {
    print_info "Creating startup scripts..."

    # Backend start script
    cat > "$PROJECT_ROOT/start-backend.sh" << 'EOF'
#!/bin/bash
cd "$(dirname "$0")/backend"
echo "Starting Uncle Mad Libs Backend API..."
poetry run uvicorn src.main:app --reload --port 8000
EOF
    chmod +x "$PROJECT_ROOT/start-backend.sh"

    # Frontend start script
    cat > "$PROJECT_ROOT/start-frontend.sh" << 'EOF'
#!/bin/bash
cd "$(dirname "$0")/frontend"
echo "Starting Uncle Mad Libs Frontend..."
npm run dev
EOF
    chmod +x "$PROJECT_ROOT/start-frontend.sh"

    # Combined start script
    cat > "$PROJECT_ROOT/start-all.sh" << 'EOF'
#!/bin/bash
PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "Starting Uncle Mad Libs Development Environment..."
echo ""

# Start Docker services if available
if command -v docker &> /dev/null; then
    if [ -f "$PROJECT_ROOT/docker-compose.yml" ]; then
        echo "Starting Docker services..."
        cd "$PROJECT_ROOT"
        if command -v docker-compose &> /dev/null; then
            docker-compose up -d
        else
            docker compose up -d
        fi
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
EOF
    chmod +x "$PROJECT_ROOT/start-all.sh"

    # Stop script
    cat > "$PROJECT_ROOT/stop-all.sh" << 'EOF'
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
EOF
    chmod +x "$PROJECT_ROOT/stop-all.sh"

    print_success "Startup scripts created"
}

# Main setup flow
echo ""
print_info "Starting setup process..."
echo ""

# Execute setup based on user choice
case $SETUP_OPTION in
    1)
        # Full setup
        if command -v docker &> /dev/null; then
            setup_docker || print_warning "Docker setup failed, continuing anyway..."
        else
            print_warning "Docker not available, skipping database setup"
        fi
        setup_backend
        setup_frontend
        create_startup_scripts
        ;;
    2)
        # Backend only
        if command -v docker &> /dev/null; then
            setup_docker || print_warning "Docker setup failed, continuing anyway..."
        fi
        setup_backend
        ;;
    3)
        # Frontend only
        setup_frontend
        ;;
    4)
        # Skip databases
        setup_backend
        setup_frontend
        create_startup_scripts
        ;;
    *)
        print_error "Invalid option"
        exit 1
        ;;
esac

# Final instructions
echo ""
echo "╔════════════════════════════════════════════╗"
echo "║          Setup Complete! 🎉                ║"
echo "╚════════════════════════════════════════════╝"
echo ""

print_info "Next steps:"
echo ""

if [ $SETUP_OPTION -eq 1 ] || [ $SETUP_OPTION -eq 2 ]; then
    print_warning "1. Add your API keys to backend/.env:"
    echo "   - DEEPGRAM_API_KEY (for voice transcription)"
    echo "   - ANTHROPIC_API_KEY (for AI story generation)"
    echo "   - OPENAI_API_KEY (alternative AI provider)"
    echo "   - AWS credentials (for media storage)"
    echo ""
fi

print_info "2. Start the application:"
if [ $SETUP_OPTION -eq 1 ]; then
    echo "   ./start-all.sh          # Start everything"
    echo "   ./start-backend.sh      # Backend only"
    echo "   ./start-frontend.sh     # Frontend only"
    echo "   ./stop-all.sh           # Stop all services"
elif [ $SETUP_OPTION -eq 2 ]; then
    echo "   ./start-backend.sh      # Start backend"
elif [ $SETUP_OPTION -eq 3 ]; then
    echo "   ./start-frontend.sh     # Start frontend"
fi

echo ""
print_info "3. Access the application:"
echo "   Backend API:  http://localhost:8000"
echo "   API Docs:     http://localhost:8000/docs"
echo "   Frontend:     http://localhost:5173"
echo ""

print_success "Happy coding! 🚀"
echo ""
