"""Chat session management service for story creation."""
import logging
from datetime import datetime, timedelta
from typing import Optional
from uuid import UUID, uuid4

from anthropic.types import MessageParam

logger = logging.getLogger(__name__)


# In-memory chat session storage (in production, use Redis)
# Structure: {session_id: {user_id, created_at, messages: [], metadata: {}}}
chat_sessions: dict[str, dict] = {}


class ChatService:
    """Service for managing chat sessions during story creation."""

    @staticmethod
    def create_session(user_id: UUID, story_type: str, group_id: UUID) -> str:
        """
        Create a new chat session.

        Args:
            user_id: User creating the story
            story_type: Type of story being created
            group_id: Group the story belongs to

        Returns:
            Session ID
        """
        session_id = str(uuid4())

        chat_sessions[session_id] = {
            "user_id": str(user_id),
            "group_id": str(group_id),
            "story_type": story_type,
            "created_at": datetime.utcnow(),
            "messages": [],
            "metadata": {},
        }

        logger.info(f"Created chat session {session_id} for user {user_id}")
        return session_id

    @staticmethod
    def get_session(session_id: str) -> Optional[dict]:
        """Get a chat session by ID."""
        return chat_sessions.get(session_id)

    @staticmethod
    def add_message(
        session_id: str,
        role: str,
        content: str,
    ) -> bool:
        """
        Add a message to a chat session.

        Args:
            session_id: Chat session ID
            role: Message role ('user' or 'assistant')
            content: Message content

        Returns:
            True if successful, False if session not found
        """
        session = chat_sessions.get(session_id)
        if not session:
            logger.warning(f"Chat session {session_id} not found")
            return False

        session["messages"].append({
            "role": role,
            "content": content,
            "timestamp": datetime.utcnow().isoformat(),
        })

        logger.debug(f"Added {role} message to session {session_id}")
        return True

    @staticmethod
    def get_messages(session_id: str) -> list[dict]:
        """
        Get all messages from a chat session.

        Args:
            session_id: Chat session ID

        Returns:
            List of messages
        """
        session = chat_sessions.get(session_id)
        if not session:
            return []

        return session["messages"]

    @staticmethod
    def get_conversation_history(session_id: str) -> list[MessageParam]:
        """
        Get conversation history in Claude API format.

        Args:
            session_id: Chat session ID

        Returns:
            List of MessageParam for Claude API
        """
        messages = ChatService.get_messages(session_id)

        # Convert to Claude format (only role and content)
        claude_messages = []
        for msg in messages:
            claude_messages.append({
                "role": msg["role"],
                "content": msg["content"],
            })

        return claude_messages

    @staticmethod
    def update_metadata(session_id: str, metadata: dict) -> bool:
        """
        Update session metadata.

        Args:
            session_id: Chat session ID
            metadata: Metadata to merge

        Returns:
            True if successful
        """
        session = chat_sessions.get(session_id)
        if not session:
            return False

        session["metadata"].update(metadata)
        return True

    @staticmethod
    def delete_session(session_id: str) -> bool:
        """
        Delete a chat session.

        Args:
            session_id: Chat session ID

        Returns:
            True if deleted
        """
        if session_id in chat_sessions:
            del chat_sessions[session_id]
            logger.info(f"Deleted chat session {session_id}")
            return True
        return False

    @staticmethod
    def cleanup_old_sessions(max_age_hours: int = 24):
        """
        Clean up old chat sessions.

        Args:
            max_age_hours: Maximum age of sessions to keep
        """
        cutoff_time = datetime.utcnow() - timedelta(hours=max_age_hours)
        sessions_to_delete = []

        for session_id, session in chat_sessions.items():
            if session["created_at"] < cutoff_time:
                sessions_to_delete.append(session_id)

        for session_id in sessions_to_delete:
            del chat_sessions[session_id]

        if sessions_to_delete:
            logger.info(f"Cleaned up {len(sessions_to_delete)} old chat sessions")

    @staticmethod
    def get_session_info(session_id: str) -> Optional[dict]:
        """
        Get session information without messages.

        Args:
            session_id: Chat session ID

        Returns:
            Session info dictionary
        """
        session = chat_sessions.get(session_id)
        if not session:
            return None

        return {
            "session_id": session_id,
            "user_id": session["user_id"],
            "group_id": session["group_id"],
            "story_type": session["story_type"],
            "created_at": session["created_at"].isoformat(),
            "message_count": len(session["messages"]),
            "metadata": session["metadata"],
        }


chat_service = ChatService()
