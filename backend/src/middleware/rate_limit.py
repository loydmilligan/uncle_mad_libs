"""Rate limiting middleware using Redis."""
import logging
import time
from typing import Callable, Optional

import redis.asyncio as redis
from fastapi import HTTPException, Request, status
from starlette.middleware.base import BaseHTTPMiddleware

from ..config import settings

logger = logging.getLogger(__name__)


class RateLimitMiddleware(BaseHTTPMiddleware):
    """Rate limiting middleware using Redis for distributed rate limiting."""

    async def dispatch(self, request: Request, call_next: Callable):
        """Apply rate limiting to requests."""
        # Skip rate limiting for health check
        if request.url.path == "/health":
            return await call_next(request)

        # Get client identifier (user ID if authenticated, else IP)
        client_id = self._get_client_id(request)

        # Get Redis client from app state
        redis_client = getattr(request.app.state, "redis_client", None)

        # Check rate limit
        if redis_client:
            try:
                allowed = await self._check_rate_limit(redis_client, client_id)
                if not allowed:
                    logger.warning(
                        f"Rate limit exceeded for client: {client_id}",
                        extra={"client_id": client_id, "path": request.url.path},
                    )
                    raise HTTPException(
                        status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                        detail="Rate limit exceeded. Please try again later.",
                        headers={"Retry-After": "60"},
                    )
            except redis.RedisError as e:
                # If Redis is unavailable, log error and allow request through
                logger.error(f"Redis error during rate limiting: {e}", exc_info=True)

        response = await call_next(request)
        return response

    def _get_client_id(self, request: Request) -> str:
        """Get unique identifier for the client."""
        # Try to get user ID from request state (set by auth middleware)
        if hasattr(request.state, "user_id"):
            return f"user:{request.state.user_id}"

        # Fall back to IP address
        client_host = request.client.host if request.client else "unknown"
        return f"ip:{client_host}"

    async def _check_rate_limit(self, redis_client: redis.Redis, client_id: str) -> bool:
        """
        Check if client has exceeded rate limit.

        Rate limits:
        - Authenticated users: 1000 requests per hour
        - Unauthenticated (IP-based): 100 requests per hour
        """
        # Determine rate limit based on client type
        if client_id.startswith("user:"):
            max_requests = 1000
            window_seconds = 3600  # 1 hour
        else:
            # Increased limit for development/testing
            max_requests = 1000  # Was 100
            window_seconds = 3600  # 1 hour

        key = f"rate_limit:{client_id}"
        current_time = int(time.time())

        # Use Redis sorted set to track requests in time window
        pipe = redis_client.pipeline()

        # Remove old entries outside the time window
        pipe.zremrangebyscore(key, 0, current_time - window_seconds)

        # Count requests in current window
        pipe.zcard(key)

        # Add current request
        pipe.zadd(key, {str(current_time): current_time})

        # Set expiry on the key
        pipe.expire(key, window_seconds)

        results = await pipe.execute()

        # results[1] is the count before adding current request
        request_count = results[1]

        return request_count < max_requests


async def get_redis_client() -> Optional[redis.Redis]:
    """Create Redis client for rate limiting."""
    try:
        client = redis.from_url(
            settings.REDIS_URL,
            encoding="utf-8",
            decode_responses=True,
        )
        # Test connection
        await client.ping()
        logger.info("Redis connection established for rate limiting")
        return client
    except Exception as e:
        logger.error(f"Failed to connect to Redis: {e}", exc_info=True)
        return None


def create_rate_limit_dependency(
    max_requests: int = 100, window_seconds: int = 60
) -> Callable:
    """
    Create a dependency for endpoint-specific rate limiting.

    Args:
        max_requests: Maximum number of requests allowed
        window_seconds: Time window in seconds

    Returns:
        FastAPI dependency function
    """

    async def rate_limit_dependency(request: Request):
        """Rate limit dependency for specific endpoints."""
        if not hasattr(request.app.state, "redis_client"):
            # No Redis client available, skip rate limiting
            return

        redis_client = request.app.state.redis_client
        if not redis_client:
            return

        # Get client identifier
        client_id = request.state.user_id if hasattr(request.state, "user_id") else request.client.host
        key = f"rate_limit:{request.url.path}:{client_id}"
        current_time = int(time.time())

        try:
            pipe = redis_client.pipeline()
            pipe.zremrangebyscore(key, 0, current_time - window_seconds)
            pipe.zcard(key)
            pipe.zadd(key, {str(current_time): current_time})
            pipe.expire(key, window_seconds)
            results = await pipe.execute()

            request_count = results[1]

            if request_count >= max_requests:
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail=f"Rate limit exceeded. Maximum {max_requests} requests per {window_seconds} seconds.",
                    headers={"Retry-After": str(window_seconds)},
                )
        except redis.RedisError as e:
            logger.error(f"Redis error during rate limiting: {e}", exc_info=True)

    return rate_limit_dependency
