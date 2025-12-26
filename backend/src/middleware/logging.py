"""Request logging middleware."""
import logging
import time
from typing import Callable

from fastapi import Request, Response
from starlette.middleware.base import BaseHTTPMiddleware

logger = logging.getLogger(__name__)


class RequestLoggingMiddleware(BaseHTTPMiddleware):
    """Middleware to log all API requests with timing information."""

    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        """Log request and response details."""
        # Start timing
        start_time = time.time()

        # Extract request info
        method = request.method
        path = request.url.path
        client_host = request.client.host if request.client else "unknown"

        # Process request
        try:
            response = await call_next(request)
            status_code = response.status_code
        except Exception as exc:
            # Log the error and re-raise
            duration_ms = (time.time() - start_time) * 1000
            logger.error(
                f"{method} {path} - ERROR after {duration_ms:.2f}ms",
                extra={
                    "method": method,
                    "path": path,
                    "client_host": client_host,
                    "duration_ms": duration_ms,
                    "error": str(exc),
                },
                exc_info=True,
            )
            raise

        # Calculate duration
        duration_ms = (time.time() - start_time) * 1000

        # Log based on status code
        log_data = {
            "method": method,
            "path": path,
            "status_code": status_code,
            "client_host": client_host,
            "duration_ms": round(duration_ms, 2),
        }

        log_message = f"{method} {path} - {status_code} in {duration_ms:.2f}ms"

        if status_code >= 500:
            logger.error(log_message, extra=log_data)
        elif status_code >= 400:
            logger.warning(log_message, extra=log_data)
        else:
            logger.info(log_message, extra=log_data)

        return response


def setup_logging(log_level: str = "INFO") -> None:
    """Configure application logging."""
    logging.basicConfig(
        level=getattr(logging, log_level.upper()),
        format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
        datefmt="%Y-%m-%d %H:%M:%S",
    )

    # Set log levels for noisy libraries
    logging.getLogger("uvicorn.access").setLevel(logging.WARNING)
    logging.getLogger("sqlalchemy.engine").setLevel(logging.WARNING)
