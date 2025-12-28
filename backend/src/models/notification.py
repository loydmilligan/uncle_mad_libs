"""Notification model for user notifications."""
from datetime import datetime
from typing import Optional
from uuid import UUID, uuid4

from sqlalchemy import ARRAY, Boolean, String, Text, Enum as SQLEnum
from sqlalchemy.dialects.postgresql import UUID as PGUUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func

from .base import Base
from .enums import NotificationType, NotificationChannel, RelatedEntityType


class Notification(Base):
    """
    Notification model.

    Represents a notification sent to a user about an event.
    Supports multiple delivery channels (push, email, in-app).
    """

    __tablename__ = "notifications"

    # Primary key
    id: Mapped[UUID] = mapped_column(
        PGUUID(as_uuid=True), primary_key=True, default=uuid4, index=True
    )

    # Foreign keys
    user_id: Mapped[UUID] = mapped_column(
        PGUUID(as_uuid=True), nullable=False, index=True
    )

    # Notification content
    notification_type: Mapped[NotificationType] = mapped_column(
        SQLEnum(NotificationType, values_callable=lambda x: [e.value for e in x]),
        nullable=False,
        index=True,
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    body: Mapped[str] = mapped_column(Text, nullable=False)

    # Related entity (polymorphic relationship)
    related_entity_type: Mapped[Optional[RelatedEntityType]] = mapped_column(
        SQLEnum(RelatedEntityType, values_callable=lambda x: [e.value for e in x]),
        nullable=True,
    )
    related_entity_id: Mapped[Optional[UUID]] = mapped_column(
        PGUUID(as_uuid=True), nullable=True
    )

    # Status tracking
    read_status: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, index=True)
    sent_via: Mapped[list[str]] = mapped_column(
        ARRAY(String), default=list, nullable=False
    )

    # External service tracking
    push_notification_id: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)
    email_message_id: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        nullable=False, server_default=func.now(), index=True
    )
    sent_at: Mapped[Optional[datetime]] = mapped_column(nullable=True)
    read_at: Mapped[Optional[datetime]] = mapped_column(nullable=True)

    def __repr__(self) -> str:
        """String representation."""
        return f"<Notification(id={self.id}, type={self.notification_type}, user_id={self.user_id})>"

    def mark_as_read(self) -> None:
        """Mark notification as read."""
        if not self.read_status:
            self.read_status = True
            self.read_at = datetime.utcnow()

    def mark_as_sent(self, channels: list[str]) -> None:
        """Mark notification as sent via specified channels."""
        self.sent_via = channels
        self.sent_at = datetime.utcnow()

    def to_dict(self) -> dict:
        """Convert to dictionary."""
        return {
            "id": str(self.id),
            "user_id": str(self.user_id),
            "notification_type": self.notification_type.value,
            "title": self.title,
            "body": self.body,
            "related_entity_type": self.related_entity_type.value if self.related_entity_type else None,
            "related_entity_id": str(self.related_entity_id) if self.related_entity_id else None,
            "read_status": self.read_status,
            "sent_via": self.sent_via,
            "push_notification_id": self.push_notification_id,
            "email_message_id": self.email_message_id,
            "created_at": self.created_at.isoformat(),
            "sent_at": self.sent_at.isoformat() if self.sent_at else None,
            "read_at": self.read_at.isoformat() if self.read_at else None,
        }
