"""FastAPI application entry point."""
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .api.v1 import api_router
from .config import settings
from .middleware.error_handler import register_error_handlers
from .middleware.logging import RequestLoggingMiddleware, setup_logging
from .middleware.rate_limit import RateLimitMiddleware, get_redis_client


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan events."""
    # Startup
    setup_logging("INFO" if not settings.DEBUG else "DEBUG")
    print("Starting Uncle Mad Libs API...")

    # Initialize Redis client for rate limiting
    redis_client = await get_redis_client()
    app.state.redis_client = redis_client

    yield

    # Shutdown
    print("Shutting down Uncle Mad Libs API...")
    if redis_client:
        await redis_client.close()


app = FastAPI(
    title="Uncle Mad Libs API",
    description="API for collaborative storytelling between Uncle Mats and Libbers with AI-assisted story creation",
    version="0.1.0",
    lifespan=lifespan,
)

# Configure CORS
cors_kwargs = {
    "allow_origins": settings.CORS_ORIGINS,
    "allow_credentials": True,
    "allow_methods": ["*"],
    "allow_headers": ["*"],
}
# Add regex pattern for local network IPs if not in production
if settings.CORS_ORIGIN_REGEX:
    cors_kwargs["allow_origin_regex"] = settings.CORS_ORIGIN_REGEX
elif settings.ENVIRONMENT == "development":
    # Allow local network IPs in development
    cors_kwargs["allow_origin_regex"] = r"https?://(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)(:\d+)?"

app.add_middleware(CORSMiddleware, **cors_kwargs)

# Add request logging middleware
app.add_middleware(RequestLoggingMiddleware)

# Add rate limiting middleware
# Note: RateLimitMiddleware will access app.state.redis_client set during lifespan
app.add_middleware(RateLimitMiddleware)

# Register error handlers
register_error_handlers(app)

# Include API routers
app.include_router(api_router, prefix="/api/v1")


@app.get("/health")
async def health_check():
    """Health check endpoint."""
    return {"status": "healthy", "service": "uncle-mad-libs-api"}
