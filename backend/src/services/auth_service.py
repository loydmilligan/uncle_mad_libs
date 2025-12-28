"""Authentication service for JWT token management."""
from datetime import datetime, timedelta
from typing import Optional, Union
from uuid import UUID

from jose import JWTError, jwt

from ..config import settings
from ..models.enums import UserRole


def create_access_token(
    user_id: UUID, role: Union[UserRole, str], expires_delta: Optional[timedelta] = None
) -> str:
    """Create a JWT access token.

    Args:
        user_id: The user's UUID
        role: The user's role (either UserRole enum or string)
        expires_delta: Optional custom expiration time

    Returns:
        The encoded JWT token
    """
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=settings.JWT_EXPIRATION_MINUTES)

    # Handle both UserRole enum and string
    role_value = role.value if isinstance(role, UserRole) else role

    to_encode = {
        "sub": str(user_id),
        "role": role_value,
        "exp": expire,
        "iat": datetime.utcnow(),
    }

    encoded_jwt = jwt.encode(to_encode, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)
    return encoded_jwt


def decode_access_token(token: str) -> dict:
    """Decode and verify a JWT access token.

    Args:
        token: The JWT token to decode

    Returns:
        The decoded token payload

    Raises:
        JWTError: If the token is invalid or expired
    """
    try:
        payload = jwt.decode(
            token, settings.JWT_SECRET_KEY, algorithms=[settings.JWT_ALGORITHM]
        )
        return payload
    except JWTError as e:
        raise JWTError(f"Invalid token: {str(e)}")


def refresh_access_token(token: str) -> str:
    """Refresh an access token.

    Args:
        token: The existing JWT token

    Returns:
        A new JWT token with extended expiration

    Raises:
        JWTError: If the token is invalid
    """
    payload = decode_access_token(token)
    user_id = UUID(payload["sub"])
    role = payload["role"]  # Keep as string

    # Create new token with fresh expiration
    return create_access_token(user_id, role)
