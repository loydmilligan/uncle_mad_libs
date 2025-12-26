"""Base Pydantic schemas."""
from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class BaseSchema(BaseModel):
    """Base schema with common configuration."""

    model_config = ConfigDict(from_attributes=True)


class TimestampSchema(BaseModel):
    """Schema for timestamp fields."""

    created_at: datetime
    updated_at: datetime


class UUIDSchema(BaseModel):
    """Schema for UUID fields."""

    id: UUID


class PaginationParams(BaseModel):
    """Pagination parameters."""

    page: int = 1
    per_page: int = 20

    model_config = ConfigDict(from_attributes=True)


class PaginationMeta(BaseModel):
    """Pagination metadata."""

    page: int
    per_page: int
    total_pages: int
    total_items: int


class ErrorResponse(BaseModel):
    """Standard error response."""

    code: str
    message: str
    details: Optional[list] = None


class SuccessResponse(BaseModel):
    """Standard success response."""

    message: str
    data: Optional[dict] = None


class ListResponse(BaseModel):
    """Standard list response with pagination."""

    items: list
    meta: PaginationMeta
