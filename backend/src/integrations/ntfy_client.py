"""ntfy push notification client."""
import logging
from typing import Optional
import httpx

from ..config import settings

logger = logging.getLogger(__name__)


class NtfyClient:
    """Client for sending push notifications via ntfy."""

    def __init__(self):
        """Initialize ntfy client."""
        self.server_url = settings.NTFY_SERVER_URL
        self.topic = settings.NTFY_TOPIC
        self.auth_token = settings.NTFY_AUTH_TOKEN
        self.username = settings.NTFY_USERNAME
        self.password = settings.NTFY_PASSWORD

        if not self.server_url or not self.topic:
            logger.warning("ntfy not configured - push notifications will be disabled")

    def _get_auth(self) -> Optional[tuple]:
        """
        Get authentication for ntfy API requests.

        Returns:
            Tuple of (username, password) for basic auth, or None
        """
        if self.username and self.password:
            return (self.username, self.password)
        return None

    def _get_headers(self) -> dict:
        """Get headers for ntfy API requests."""
        headers = {
            "Content-Type": "text/plain; charset=utf-8",
        }

        # Bearer token takes precedence over basic auth
        if self.auth_token:
            headers["Authorization"] = f"Bearer {self.auth_token}"

        return headers

    async def send_notification(
        self,
        title: str,
        message: str,
        priority: int = 3,  # 1=min, 3=default, 5=max
        tags: Optional[list[str]] = None,
        click_url: Optional[str] = None,
        actions: Optional[list[dict]] = None,
    ) -> Optional[str]:
        """
        Send a push notification via ntfy.

        Args:
            title: Notification title
            message: Notification message
            priority: Priority level (1-5)
            tags: Optional list of tags (e.g., ["warning", "skull"])
            click_url: Optional URL to open when notification is clicked
            actions: Optional list of action buttons

        Returns:
            Notification ID if successful, None otherwise

        Example:
            await ntfy_client.send_notification(
                title="New Story Ready!",
                message="Luna's Magical Garden is ready to read",
                priority=4,
                tags=["tada", "books"],
                click_url="https://app.example.com/stories/123"
            )
        """
        if not self.server_url or not self.topic:
            logger.warning("ntfy not configured - skipping push notification")
            return None

        try:
            # Build headers
            headers = self._get_headers()
            headers["Title"] = title
            headers["Priority"] = str(priority)

            if tags:
                headers["Tags"] = ",".join(tags)

            if click_url:
                headers["Click"] = click_url

            if actions:
                # Format: action=view, label=Open, url=https://...
                action_strings = []
                for action in actions:
                    action_str = f"action={action.get('action', 'view')}, label={action.get('label', 'Open')}"
                    if action.get('url'):
                        action_str += f", url={action['url']}"
                    action_strings.append(action_str)
                headers["Actions"] = "; ".join(action_strings)

            # Send notification
            url = f"{self.server_url}/{self.topic}"
            auth = self._get_auth()  # Get basic auth credentials if available

            async with httpx.AsyncClient() as client:
                response = await client.post(
                    url,
                    content=message.encode('utf-8'),
                    headers=headers,
                    auth=auth,  # Will use basic auth if auth_token is not set
                    timeout=10.0,
                )

                if response.status_code == 200:
                    # ntfy returns JSON with message id
                    result = response.json()
                    notification_id = result.get("id")
                    logger.info(f"Sent ntfy notification: {title} (ID: {notification_id})")
                    return notification_id
                else:
                    logger.error(f"Failed to send ntfy notification: {response.status_code} - {response.text}")
                    return None

        except Exception as e:
            logger.error(f"Error sending ntfy notification: {e}", exc_info=True)
            return None

    async def send_notification_to_user(
        self,
        user_id: str,
        title: str,
        message: str,
        notification_type: str,
        related_entity_id: Optional[str] = None,
        priority: int = 3,
    ) -> Optional[str]:
        """
        Send a notification to a specific user.

        Args:
            user_id: User ID to send notification to
            title: Notification title
            message: Notification message
            notification_type: Type of notification (e.g., "new_blanks", "video_ready")
            related_entity_id: Optional ID of related entity
            priority: Priority level (1-5)

        Returns:
            Notification ID if successful, None otherwise
        """
        # Build click URL based on notification type
        click_url = None
        if related_entity_id:
            if notification_type == "new_blanks":
                click_url = f"{settings.CORS_ORIGINS[0]}/libber/sessions/{related_entity_id}"
            elif notification_type == "video_ready":
                click_url = f"{settings.CORS_ORIGINS[0]}/libber/videos/{related_entity_id}"
            elif notification_type == "story_complete":
                click_url = f"{settings.CORS_ORIGINS[0]}/libber/storybooks/{related_entity_id}"
            elif notification_type == "feedback_received":
                click_url = f"{settings.CORS_ORIGINS[0]}/libber/feedback"

        # Set tags based on notification type
        tags = []
        if notification_type == "new_blanks":
            tags = ["pencil", "books"]
        elif notification_type == "video_ready":
            tags = ["movie_camera", "tada"]
        elif notification_type == "story_complete":
            tags = ["books", "sparkles"]
        elif notification_type == "feedback_received":
            tags = ["love_letter", "heart"]

        return await self.send_notification(
            title=title,
            message=message,
            priority=priority,
            tags=tags,
            click_url=click_url,
        )


# Global ntfy client instance
ntfy_client = NtfyClient()
