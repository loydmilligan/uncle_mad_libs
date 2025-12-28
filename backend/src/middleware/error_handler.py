"""Global error handlers for FastAPI."""
import logging
from typing import Union

from fastapi import FastAPI, HTTPException, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import ValidationError
from sqlalchemy.exc import IntegrityError, SQLAlchemyError

from ..schemas.base import ErrorResponse

logger = logging.getLogger(__name__)


def register_error_handlers(app: FastAPI) -> None:
    """Register all global error handlers."""

    @app.exception_handler(HTTPException)
    async def http_exception_handler(request: Request, exc: HTTPException):
        """Handle HTTP exceptions."""
        logger.warning(
            f"HTTP exception: {exc.status_code} - {exc.detail}",
            extra={"path": request.url.path, "method": request.method},
        )

        # Handle dict detail (e.g., {'message': '...', 'errors': [...]})
        if isinstance(exc.detail, dict):
            message = exc.detail.get("message", str(exc.detail))
            details = exc.detail.get("errors")
        else:
            message = str(exc.detail)
            details = None

        return JSONResponse(
            status_code=exc.status_code,
            content=ErrorResponse(
                code=f"HTTP_{exc.status_code}",
                message=message,
                details=details,
            ).model_dump(),
        )

    @app.exception_handler(RequestValidationError)
    async def validation_exception_handler(request: Request, exc: RequestValidationError):
        """Handle request validation errors."""
        errors = []
        for error in exc.errors():
            errors.append(
                {
                    "field": ".".join(str(loc) for loc in error["loc"]),
                    "message": error["msg"],
                    "type": error["type"],
                }
            )

        logger.warning(
            f"Validation error: {len(errors)} errors",
            extra={"path": request.url.path, "method": request.method, "errors": errors},
        )

        return JSONResponse(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            content=ErrorResponse(
                code="VALIDATION_ERROR",
                message="Request validation failed",
                details=errors,
            ).model_dump(),
        )

    @app.exception_handler(ValidationError)
    async def pydantic_validation_exception_handler(request: Request, exc: ValidationError):
        """Handle Pydantic validation errors."""
        errors = []
        for error in exc.errors():
            errors.append(
                {
                    "field": ".".join(str(loc) for loc in error["loc"]),
                    "message": error["msg"],
                    "type": error["type"],
                }
            )

        logger.warning(
            f"Pydantic validation error: {len(errors)} errors",
            extra={"path": request.url.path, "method": request.method, "errors": errors},
        )

        return JSONResponse(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            content=ErrorResponse(
                code="VALIDATION_ERROR",
                message="Data validation failed",
                details=errors,
            ).model_dump(),
        )

    @app.exception_handler(IntegrityError)
    async def integrity_error_handler(request: Request, exc: IntegrityError):
        """Handle database integrity errors."""
        logger.error(
            f"Database integrity error: {str(exc)}",
            extra={"path": request.url.path, "method": request.method},
            exc_info=True,
        )

        # Extract constraint name if available
        error_detail = str(exc.orig) if hasattr(exc, "orig") else str(exc)

        if "unique" in error_detail.lower():
            message = "A record with this value already exists"
            code = "DUPLICATE_ENTRY"
        elif "foreign key" in error_detail.lower():
            message = "Referenced record does not exist"
            code = "FOREIGN_KEY_VIOLATION"
        else:
            message = "Database constraint violation"
            code = "INTEGRITY_ERROR"

        return JSONResponse(
            status_code=status.HTTP_409_CONFLICT,
            content=ErrorResponse(
                code=code,
                message=message,
            ).model_dump(),
        )

    @app.exception_handler(SQLAlchemyError)
    async def sqlalchemy_error_handler(request: Request, exc: SQLAlchemyError):
        """Handle general SQLAlchemy errors."""
        logger.error(
            f"Database error: {str(exc)}",
            extra={"path": request.url.path, "method": request.method},
            exc_info=True,
        )

        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content=ErrorResponse(
                code="DATABASE_ERROR",
                message="A database error occurred",
            ).model_dump(),
        )

    @app.exception_handler(Exception)
    async def general_exception_handler(request: Request, exc: Exception):
        """Handle all other uncaught exceptions."""
        logger.error(
            f"Unhandled exception: {type(exc).__name__} - {str(exc)}",
            extra={"path": request.url.path, "method": request.method},
            exc_info=True,
        )

        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content=ErrorResponse(
                code="INTERNAL_SERVER_ERROR",
                message="An unexpected error occurred",
            ).model_dump(),
        )
