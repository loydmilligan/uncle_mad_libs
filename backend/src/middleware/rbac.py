"""Role-Based Access Control (RBAC) middleware."""
from functools import wraps
from typing import Callable, List

from fastapi import Depends, HTTPException, status

from ..models.enums import UserRole
from ..models.user import User
from .auth import get_current_active_user


def require_role(allowed_roles: List[UserRole]) -> Callable:
    """Decorator to require specific user roles.

    Args:
        allowed_roles: List of roles that are allowed to access the endpoint

    Returns:
        Dependency function that checks user role

    Raises:
        HTTPException: If user doesn't have required role
    """

    async def role_checker(current_user: User = Depends(get_current_active_user)) -> User:
        # Convert allowed roles to string values for comparison
        allowed_role_values = [r.value for r in allowed_roles]

        # current_user.role is now a string, so compare with string values
        if current_user.role not in allowed_role_values:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access denied. Required roles: {allowed_role_values}",
            )
        return current_user

    return role_checker


# Convenience dependencies for common role checks
require_uncle_mat = require_role([UserRole.UNCLE_MAT])
require_libber = require_role([UserRole.LIBBER])
require_any_user = require_role([UserRole.UNCLE_MAT, UserRole.LIBBER])
