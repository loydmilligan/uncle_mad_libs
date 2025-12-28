"""Notification API endpoints."""
from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from ...database import get_db
from ...middleware.auth import get_current_active_user
from ...models.user import User
from ...schemas.notification import (
    NotificationResponse,
    NotificationListResponse,
    NotificationCreateRequest,
    MarkAsReadResponse,
    UnreadCountResponse,
)
from ...services.notification_service import notification_service

router = APIRouter(prefix="/notifications", tags=["notifications"])


@router.get("", response_model=NotificationListResponse)
async def list_notifications(
    unread_only: bool = Query(False, description="Only return unread notifications"),
    page: int = Query(1, ge=1, description="Page number"),
    per_page: int = Query(50, ge=1, le=100, description="Items per page"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """
    List notifications for the current user.

    Args:
        unread_only: Only return unread notifications
        page: Page number
        per_page: Items per page
        db: Database session
        current_user: Current authenticated user

    Returns:
        Paginated list of notifications
    """
    offset = (page - 1) * per_page

    notifications, total = notification_service.get_user_notifications(
        db=db,
        user_id=current_user.id,
        unread_only=unread_only,
        limit=per_page,
        offset=offset,
    )

    unread_count = notification_service.get_unread_count(db, current_user.id)

    return NotificationListResponse(
        items=[NotificationResponse.model_validate(n) for n in notifications],
        total=total,
        page=page,
        per_page=per_page,
        unread_count=unread_count,
    )


@router.get("/unread-count", response_model=UnreadCountResponse)
async def get_unread_count(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """
    Get count of unread notifications for current user.

    Args:
        db: Database session
        current_user: Current authenticated user

    Returns:
        Unread notification count
    """
    unread_count = notification_service.get_unread_count(db, current_user.id)

    return UnreadCountResponse(unread_count=unread_count)


@router.put("/{notification_id}/read", response_model=NotificationResponse)
async def mark_notification_as_read(
    notification_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """
    Mark a notification as read.

    Args:
        notification_id: Notification ID
        db: Database session
        current_user: Current authenticated user

    Returns:
        Updated notification

    Raises:
        HTTPException: If notification not found or unauthorized
    """
    notification = notification_service.mark_as_read(
        db=db,
        notification_id=notification_id,
        user_id=current_user.id,
    )

    if not notification:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Notification not found or you don't have permission to access it",
        )

    return NotificationResponse.model_validate(notification)


@router.put("/read-all", response_model=MarkAsReadResponse)
async def mark_all_as_read(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """
    Mark all notifications as read for current user.

    Args:
        db: Database session
        current_user: Current authenticated user

    Returns:
        Count of marked notifications
    """
    count = notification_service.mark_all_as_read(db, current_user.id)

    return MarkAsReadResponse(
        marked_count=count,
        message=f"Marked {count} notification(s) as read",
    )


@router.get("/{notification_id}", response_model=NotificationResponse)
async def get_notification(
    notification_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """
    Get a specific notification by ID.

    Args:
        notification_id: Notification ID
        db: Database session
        current_user: Current authenticated user

    Returns:
        Notification details

    Raises:
        HTTPException: If notification not found or unauthorized
    """
    from ...models.notification import Notification

    notification = (
        db.query(Notification)
        .filter(
            Notification.id == notification_id,
            Notification.user_id == current_user.id,
        )
        .first()
    )

    if not notification:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Notification not found or you don't have permission to access it",
        )

    return NotificationResponse.model_validate(notification)


# Admin/testing endpoint (optional - for development)
@router.post("", response_model=NotificationResponse, status_code=status.HTTP_201_CREATED)
async def create_notification(
    notification_data: NotificationCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """
    Create a notification (for testing/admin purposes).

    Note: In production, notifications should be created by the system,
    not directly via API. This endpoint is useful for testing.

    Args:
        notification_data: Notification data
        db: Database session
        current_user: Current authenticated user

    Returns:
        Created notification
    """
    notification = await notification_service.create_notification(
        db=db,
        user_id=notification_data.user_id,
        notification_type=notification_data.notification_type,
        title=notification_data.title,
        body=notification_data.body,
        channels=notification_data.channels,
        related_entity_type=notification_data.related_entity_type,
        related_entity_id=notification_data.related_entity_id,
        priority=notification_data.priority,
    )

    return NotificationResponse.model_validate(notification)
