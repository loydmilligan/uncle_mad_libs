"""Email client for sending notifications via Gmail SMTP."""
import logging
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from typing import Optional
from datetime import datetime

from ..config import settings

logger = logging.getLogger(__name__)


class EmailClient:
    """Client for sending email notifications via Gmail SMTP."""

    def __init__(self):
        """Initialize email client."""
        self.smtp_server = settings.SMTP_SERVER
        self.smtp_port = settings.SMTP_PORT
        self.username = settings.SMTP_USERNAME
        self.password = settings.SMTP_PASSWORD
        self.from_email = settings.SMTP_FROM_EMAIL or settings.SMTP_USERNAME
        self.from_name = settings.SMTP_FROM_NAME

        if not self.username or not self.password:
            logger.warning("SMTP not configured - email notifications will be disabled")

    def send_email(
        self,
        to_email: str,
        subject: str,
        body_text: str,
        body_html: Optional[str] = None,
    ) -> Optional[str]:
        """
        Send an email via Gmail SMTP.

        Args:
            to_email: Recipient email address
            subject: Email subject
            body_text: Plain text email body
            body_html: Optional HTML email body

        Returns:
            Message ID if successful, None otherwise
        """
        if not self.username or not self.password:
            logger.warning("SMTP not configured - skipping email notification")
            return None

        try:
            # Create message
            msg = MIMEMultipart('alternative')
            msg['Subject'] = subject
            msg['From'] = f"{self.from_name} <{self.from_email}>"
            msg['To'] = to_email
            msg['Date'] = datetime.utcnow().strftime('%a, %d %b %Y %H:%M:%S +0000')

            # Attach plain text body
            part1 = MIMEText(body_text, 'plain')
            msg.attach(part1)

            # Attach HTML body if provided
            if body_html:
                part2 = MIMEText(body_html, 'html')
                msg.attach(part2)

            # Send email
            with smtplib.SMTP(self.smtp_server, self.smtp_port) as server:
                server.starttls()  # Upgrade to secure connection
                server.login(self.username, self.password)
                server.send_message(msg)

            # Generate a simple message ID
            message_id = f"{datetime.utcnow().timestamp()}@{to_email}"
            logger.info(f"Sent email to {to_email}: {subject}")
            return message_id

        except Exception as e:
            logger.error(f"Error sending email to {to_email}: {e}", exc_info=True)
            return None

    def send_notification_email(
        self,
        to_email: str,
        title: str,
        message: str,
        notification_type: str,
        related_entity_id: Optional[str] = None,
    ) -> Optional[str]:
        """
        Send a notification email with Uncle Mad Libs branding.

        Args:
            to_email: Recipient email address
            title: Notification title
            message: Notification message
            notification_type: Type of notification
            related_entity_id: Optional ID of related entity

        Returns:
            Message ID if successful, None otherwise
        """
        # Build action URL
        action_url = None
        action_text = "View Now"
        if related_entity_id:
            base_url = settings.CORS_ORIGINS[0] if settings.CORS_ORIGINS else "http://localhost:3000"
            if notification_type == "new_blanks":
                action_url = f"{base_url}/libber/sessions/{related_entity_id}"
                action_text = "Start Learning"
            elif notification_type == "video_ready":
                action_url = f"{base_url}/libber/videos/{related_entity_id}"
                action_text = "Watch Video"
            elif notification_type == "story_complete":
                action_url = f"{base_url}/libber/storybooks/{related_entity_id}"
                action_text = "Read Story"
            elif notification_type == "feedback_received":
                action_url = f"{base_url}/libber/feedback"
                action_text = "View Feedback"

        # Create plain text version
        text_body = f"""{title}

{message}

"""
        if action_url:
            text_body += f"{action_text}: {action_url}\n\n"

        text_body += """
---
Uncle Mad Libs
Making learning fun, one story at a time!
"""

        # Create HTML version
        html_body = f"""
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f5f5f5; margin: 0; padding: 20px;">
    <div style="max-width: 600px; margin: 0 auto; background-color: white; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
        <!-- Header -->
        <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px 20px; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 28px; font-weight: bold;">Uncle Mad Libs</h1>
        </div>

        <!-- Content -->
        <div style="padding: 30px 20px;">
            <h2 style="color: #333; margin-top: 0; font-size: 22px;">{title}</h2>
            <p style="color: #666; font-size: 16px; line-height: 1.6;">{message}</p>

            {f'<div style="text-align: center; margin: 30px 0;"><a href="{action_url}" style="display: inline-block; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: bold; font-size: 16px;">{action_text}</a></div>' if action_url else ''}
        </div>

        <!-- Footer -->
        <div style="background-color: #f8f8f8; padding: 20px; text-align: center; border-top: 1px solid #e0e0e0;">
            <p style="color: #999; font-size: 14px; margin: 0;">Making learning fun, one story at a time!</p>
        </div>
    </div>
</body>
</html>
"""

        return self.send_email(
            to_email=to_email,
            subject=title,
            body_text=text_body,
            body_html=html_body,
        )


# Global email client instance
email_client = EmailClient()
