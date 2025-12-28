"""Notification schemas for API requests and responses."""
from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, Field

from ..models.enums import NotificationType, NotificationChannel, RelatedEntityType


class NotificationResponse(BaseModel):
    """Notification response schema."""

    id: UUID
    user_id: UUID = Field(..., serialization_alias="userId")
    notification_type: NotificationType = Field(..., serialization_alias="notificationType")
    title: str
    body: str
    related_entity_type: Optional[RelatedEntityType] = Field(None, serialization_alias="relatedEntityType")
    related_entity_id: Optional[UUID] = Field(None, serialization_alias="relatedEntityId")
    read_status: bool = Field(..., serialization_alias="readStatus")
    sent_via: list[str] = Field(..., serialization_alias="sentVia")
    created_at: datetime = Field(..., serialization_alias="createdAt")
    sent_at: Optional[datetime] = Field(None, serialization_alias="sentAt")
    read_at: Optional[datetime] = Field(None, serialization_alias="readAt")

    model_config = {"from_attributes": True, "populate_by_name": True}


class NotificationListResponse(BaseModel):
    """List of notifications with pagination."""

    items: list[NotificationResponse]
    total: int
    page: int = 1
    per_page: int = Field(50, serialization_alias="perPage")
    unread_count: int = Field(..., serialization_alias="unreadCount")

    model_config = {"populate_by_name": True}


class NotificationCreateRequest(BaseModel):
    """Request to create a notification (for testing/admin)."""

    user_id: UUID = Field(..., alias="userId")
    notification_type: NotificationType = Field(..., alias="notificationType")
    title: str = Field(..., min_length=1, max_length=200)
    body: str = Field(..., min_length=1, max_length=1000)
    channels: list[NotificationChannel] = Field(default=[NotificationChannel.IN_APP])
    related_entity_type: Optional[RelatedEntityType] = Field(None, alias="relatedEntityType")
    related_entity_id: Optional[UUID] = Field(None, alias="relatedEntityId")
    priority: int = Field(3, ge=1, le=5)

    model_config = {"populate_by_name": True}


class MarkAsReadRequest(BaseModel):
    """Request to mark notification(s) as read."""

    notification_ids: Optional[list[UUID]] = Field(None, alias="notificationIds")
    mark_all: bool = Field(False, alias="markAll")

    model_config = {"populate_by_name": True}


class MarkAsReadResponse(BaseModel):
    """Response after marking notifications as read."""

    marked_count: int = Field(..., serialization_alias="markedCount")
    message: str

    model_config = {"populate_by_name": True}


class UnreadCountResponse(BaseModel):
    """Response with unread notification count."""

    unread_count: int = Field(..., serialization_alias="unreadCount")

    model_config = {"populate_by_name": True}
