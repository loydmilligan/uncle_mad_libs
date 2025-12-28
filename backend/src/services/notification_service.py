"""Notification service for managing user notifications."""
import logging
from typing import Optional, List
from uuid import UUID
from datetime import datetime

from sqlalchemy.orm import Session

from ..models.notification import Notification
from ..models.user import User
from ..models.enums import NotificationType, NotificationChannel, RelatedEntityType
from ..integrations.ntfy_client import ntfy_client
from ..integrations.email_client import email_client

logger = logging.getLogger(__name__)


class NotificationService:
    """Service for creating and managing notifications."""

    @staticmethod
    async def create_notification(
        db: Session,
        user_id: UUID,
        notification_type: NotificationType,
        title: str,
        body: str,
        channels: List[NotificationChannel],
        related_entity_type: Optional[RelatedEntityType] = None,
        related_entity_id: Optional[UUID] = None,
        priority: int = 3,
    ) -> Notification:
        """
        Create and send a notification to a user.

        Args:
            db: Database session
            user_id: User ID to send notification to
            notification_type: Type of notification
            title: Notification title
            body: Notification body/message
            channels: List of channels to send through (push, email, in_app)
            related_entity_type: Optional type of related entity
            related_entity_id: Optional ID of related entity
            priority: Priority level for push notifications (1-5)

        Returns:
            Created Notification object
        """
        # Get user for email address
        user = db.query(User).filter(User.id == user_id).first()
        if not user:
            logger.error(f"User {user_id} not found for notification")
            raise ValueError(f"User {user_id} not found")

        # Create notification record
        notification = Notification(
            user_id=user_id,
            notification_type=notification_type,
            title=title,
            body=body,
            related_entity_type=related_entity_type,
            related_entity_id=related_entity_id,
        )

        db.add(notification)
        db.flush()  # Get the notification ID

        # Send through requested channels
        sent_via = []

        # Send push notification via ntfy
        if NotificationChannel.PUSH in channels:
            try:
                push_id = await ntfy_client.send_notification_to_user(
                    user_id=str(user_id),
                    title=title,
                    message=body,
                    notification_type=notification_type.value,
                    related_entity_id=str(related_entity_id) if related_entity_id else None,
                    priority=priority,
                )
                if push_id:
                    notification.push_notification_id = push_id
                    sent_via.append(NotificationChannel.PUSH.value)
                    logger.info(f"Sent push notification {push_id} to user {user_id}")
            except Exception as e:
                logger.error(f"Failed to send push notification: {e}", exc_info=True)

        # Send email notification
        if NotificationChannel.EMAIL in channels and user.email:
            try:
                email_id = email_client.send_notification_email(
                    to_email=user.email,
                    title=title,
                    message=body,
                    notification_type=notification_type.value,
                    related_entity_id=str(related_entity_id) if related_entity_id else None,
                )
                if email_id:
                    notification.email_message_id = email_id
                    sent_via.append(NotificationChannel.EMAIL.value)
                    logger.info(f"Sent email notification to {user.email}")
            except Exception as e:
                logger.error(f"Failed to send email notification: {e}", exc_info=True)

        # In-app notifications are always "sent" (stored in database)
        if NotificationChannel.IN_APP in channels:
            sent_via.append(NotificationChannel.IN_APP.value)

        # Update notification with sent channels
        notification.mark_as_sent(sent_via)

        db.commit()
        db.refresh(notification)

        logger.info(
            f"Created notification {notification.id} for user {user_id} "
            f"(type: {notification_type.value}, channels: {sent_via})"
        )

        return notification

    @staticmethod
    def get_user_notifications(
        db: Session,
        user_id: UUID,
        unread_only: bool = False,
        limit: int = 50,
        offset: int = 0,
    ) -> tuple[List[Notification], int]:
        """
        Get notifications for a user.

        Args:
            db: Database session
            user_id: User ID
            unread_only: Only return unread notifications
            limit: Maximum number of notifications to return
            offset: Offset for pagination

        Returns:
            Tuple of (notifications list, total count)
        """
        query = db.query(Notification).filter(Notification.user_id == user_id)

        if unread_only:
            query = query.filter(Notification.read_status == False)

        total = query.count()
        notifications = (
            query.order_by(Notification.created_at.desc())
            .offset(offset)
            .limit(limit)
            .all()
        )

        return notifications, total

    @staticmethod
    def mark_as_read(db: Session, notification_id: UUID, user_id: UUID) -> Optional[Notification]:
        """
        Mark a notification as read.

        Args:
            db: Database session
            notification_id: Notification ID
            user_id: User ID (for authorization)

        Returns:
            Updated Notification or None if not found/unauthorized
        """
        notification = (
            db.query(Notification)
            .filter(
                Notification.id == notification_id,
                Notification.user_id == user_id,
            )
            .first()
        )

        if not notification:
            return None

        notification.mark_as_read()
        db.commit()
        db.refresh(notification)

        return notification

    @staticmethod
    def mark_all_as_read(db: Session, user_id: UUID) -> int:
        """
        Mark all notifications for a user as read.

        Args:
            db: Database session
            user_id: User ID

        Returns:
            Number of notifications marked as read
        """
        count = (
            db.query(Notification)
            .filter(
                Notification.user_id == user_id,
                Notification.read_status == False,
            )
            .update(
                {
                    Notification.read_status: True,
                    Notification.read_at: datetime.utcnow(),
                }
            )
        )

        db.commit()
        return count

    @staticmethod
    def get_unread_count(db: Session, user_id: UUID) -> int:
        """
        Get count of unread notifications for a user.

        Args:
            db: Database session
            user_id: User ID

        Returns:
            Count of unread notifications
        """
        return (
            db.query(Notification)
            .filter(
                Notification.user_id == user_id,
                Notification.read_status == False,
            )
            .count()
        )

    # Convenience methods for specific notification types

    @staticmethod
    async def notify_new_blanks(
        db: Session,
        user_id: UUID,
        madlib_id: UUID,
        story_title: str,
        channels: Optional[List[NotificationChannel]] = None,
    ) -> Notification:
        """Send notification when new mad lib blanks are available."""
        if channels is None:
            channels = [NotificationChannel.PUSH, NotificationChannel.EMAIL, NotificationChannel.IN_APP]

        return await NotificationService.create_notification(
            db=db,
            user_id=user_id,
            notification_type=NotificationType.NEW_BLANKS,
            title="New Story Ready!",
            body=f"A new Mad Libs activity is ready for you: {story_title}",
            channels=channels,
            related_entity_type=RelatedEntityType.MAD_LIB,
            related_entity_id=madlib_id,
            priority=4,
        )

    @staticmethod
    async def notify_video_ready(
        db: Session,
        user_id: UUID,
        video_id: UUID,
        channels: Optional[List[NotificationChannel]] = None,
    ) -> Notification:
        """Send notification when video is ready."""
        if channels is None:
            channels = [NotificationChannel.PUSH, NotificationChannel.EMAIL, NotificationChannel.IN_APP]

        return await NotificationService.create_notification(
            db=db,
            user_id=user_id,
            notification_type=NotificationType.VIDEO_READY,
            title="Your Video is Ready!",
            body="Your personalized story video has been created. Click to watch!",
            channels=channels,
            related_entity_type=RelatedEntityType.VIDEO,
            related_entity_id=video_id,
            priority=5,
        )

    @staticmethod
    async def notify_story_complete(
        db: Session,
        user_id: UUID,
        storybook_id: UUID,
        story_title: str,
        channels: Optional[List[NotificationChannel]] = None,
    ) -> Notification:
        """Send notification when story book is complete."""
        if channels is None:
            channels = [NotificationChannel.PUSH, NotificationChannel.EMAIL, NotificationChannel.IN_APP]

        return await NotificationService.create_notification(
            db=db,
            user_id=user_id,
            notification_type=NotificationType.STORY_COMPLETE,
            title="Story Book Complete!",
            body=f"The story '{story_title}' is ready to read!",
            channels=channels,
            related_entity_type=RelatedEntityType.STORY_BOOK,
            related_entity_id=storybook_id,
            priority=4,
        )

    @staticmethod
    async def notify_feedback_received(
        db: Session,
        user_id: UUID,
        feedback_id: UUID,
        from_name: str,
        channels: Optional[List[NotificationChannel]] = None,
    ) -> Notification:
        """Send notification when feedback is received."""
        if channels is None:
            channels = [NotificationChannel.PUSH, NotificationChannel.EMAIL, NotificationChannel.IN_APP]

        return await NotificationService.create_notification(
            db=db,
            user_id=user_id,
            notification_type=NotificationType.FEEDBACK_RECEIVED,
            title="New Feedback!",
            body=f"{from_name} sent you feedback on your work!",
            channels=channels,
            related_entity_type=RelatedEntityType.FEEDBACK_MESSAGE,
            related_entity_id=feedback_id,
            priority=3,
        )

    @staticmethod
    async def notify_session_reminder(
        db: Session,
        user_id: UUID,
        session_id: UUID,
        channels: Optional[List[NotificationChannel]] = None,
    ) -> Notification:
        """Send reminder notification for learning session."""
        if channels is None:
            channels = [NotificationChannel.PUSH, NotificationChannel.IN_APP]

        return await NotificationService.create_notification(
            db=db,
            user_id=user_id,
            notification_type=NotificationType.SESSION_REMINDER,
            title="Time to Learn!",
            body="You have a learning session waiting for you!",
            channels=channels,
            related_entity_type=RelatedEntityType.LEARNING_SESSION,
            related_entity_id=session_id,
            priority=3,
        )


notification_service = NotificationService()
