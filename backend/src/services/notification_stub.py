"""
Notification Service Stub
Placeholder for notification system to be implemented in Phase 10 (T242-T255).

This stub provides the interface that will be used to trigger notifications
when mad libs are submitted, allowing Phase 4 to be complete while deferring
the full notification implementation to Phase 10.
"""
import logging
from typing import List
from uuid import UUID

logger = logging.getLogger(__name__)


class NotificationStub:
    """
    Stub for notification service.

    This will be replaced with the full NotificationService in Phase 10.
    For now, it logs the notification intent for testing and verification.
    """

    @staticmethod
    async def notify_libbers_new_blanks(
        group_id: UUID,
        madlib_id: UUID,
        story_title: str,
        blank_count: int,
    ) -> int:
        """
        Trigger notifications to all Libbers in a group about new blanks.

        This stub logs the notification intent. In Phase 10, this will:
        1. Query all Libbers in the group
        2. Create Notification records in database
        3. Send push notifications via external service
        4. Send in-app notifications

        Args:
            group_id: ID of the group whose Libbers should be notified
            madlib_id: ID of the mad lib with new blanks
            story_title: Title of the story for notification message
            blank_count: Number of blanks available

        Returns:
            Number of Libbers notified (0 in stub)
        """
        logger.info(
            f"[NOTIFICATION STUB] Would notify Libbers in group {group_id} "
            f"about new mad lib {madlib_id}: '{story_title}' with {blank_count} blanks"
        )

        # TODO Phase 10 (T245): Implement full notification logic
        # - Query group members where role = 'libber' and status = 'active'
        # - Create Notification records with type = 'new_blanks'
        # - Send push notifications via push_client
        # - Send in-app notifications

        return 0  # Stub returns 0, real implementation returns count

    @staticmethod
    async def notify_libber_video_ready(
        libber_id: UUID,
        video_id: UUID,
        story_title: str,
    ) -> bool:
        """
        Notify a specific Libber that their video is ready.

        This stub logs the notification intent. In Phase 10, this will
        create a notification and send it via push and in-app channels.

        Args:
            libber_id: ID of the Libber to notify
            video_id: ID of the ready video
            story_title: Title of the story for notification message

        Returns:
            True if notification sent successfully (always True in stub)
        """
        logger.info(
            f"[NOTIFICATION STUB] Would notify Libber {libber_id} "
            f"that video {video_id} is ready for '{story_title}'"
        )

        # TODO Phase 10 (T245): Implement full notification logic

        return True

    @staticmethod
    async def notify_libbers_story_complete(
        group_id: UUID,
        storybook_id: UUID,
        story_title: str,
    ) -> int:
        """
        Notify all Libbers in a group that a story book is complete.

        This stub logs the notification intent. In Phase 10, this will
        send notifications to all Libbers who contributed to the story.

        Args:
            group_id: ID of the group whose Libbers should be notified
            storybook_id: ID of the completed story book
            story_title: Title of the story for notification message

        Returns:
            Number of Libbers notified (0 in stub)
        """
        logger.info(
            f"[NOTIFICATION STUB] Would notify Libbers in group {group_id} "
            f"that story book {storybook_id} is complete: '{story_title}'"
        )

        # TODO Phase 10 (T245): Implement full notification logic

        return 0
