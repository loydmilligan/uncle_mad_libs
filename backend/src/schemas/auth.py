"""Authentication schemas."""
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, EmailStr, Field

from ..models.enums import UserRole


class UserRegister(BaseModel):
    """User registration request."""

    email: EmailStr
    password: str = Field(..., min_length=8, max_length=100)
    display_name: str = Field(..., min_length=2, max_length=100)
    role: UserRole
    age: Optional[int] = Field(None, ge=5, le=100)


class UserLogin(BaseModel):
    """User login request."""

    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    """JWT token response."""

    access_token: str
    token_type: str = "bearer"
    user_id: UUID
    role: UserRole


class TokenRefresh(BaseModel):
    """Token refresh request."""

    token: str


class UserResponse(BaseModel):
    """User response schema."""

    id: UUID
    email: str
    display_name: str
    role: UserRole
    avatar_url: Optional[str] = None
    age: Optional[int] = None

    model_config = {"from_attributes": True}
