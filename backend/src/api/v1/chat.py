"""Chat API endpoints for story creation."""
import logging

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ...database import get_db
from ...middleware.auth import get_current_active_user
from ...middleware.rbac import require_uncle_mat
from ...models.user import User
from ...schemas.story import (
    ChatMessageRequest,
    ChatMessageResponse,
    ChatHistoryResponse,
    ChatMessage,
)
from ...services.chat_service import chat_service
from ...services.story_service import story_service

router = APIRouter(prefix="/chat", tags=["chat"])
logger = logging.getLogger(__name__)


@router.post("/stories", response_model=ChatMessageResponse)
async def chat_with_ai(
    request: ChatMessageRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_uncle_mat),
):
    """
    Chat with AI to create a story.

    Args:
        request: Chat message request
        db: Database session
        current_user: Current authenticated user

    Returns:
        AI response with session ID

    Raises:
        HTTPException: If chat fails
    """
    try:
        # Get or create chat session
        if request.session_id:
            session = chat_service.get_session(request.session_id)
            if not session:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Chat session not found",
                )
            session_id = request.session_id
        else:
            # Create new session
            session_id = chat_service.create_session(
                user_id=current_user.id,
                story_type=request.story_type.value,
                group_id=request.group_id,
            )

        # Add user message to session
        chat_service.add_message(
            session_id=session_id,
            role="user",
            content=request.message,
        )

        # Get conversation history
        conversation_history = chat_service.get_conversation_history(session_id)

        # Generate AI response
        ai_response = await story_service.generate_story_with_ai(
            story_type=request.story_type,
            requirements={},  # Will use conversation context
            conversation_history=conversation_history,
        )

        # Add AI response to session
        chat_service.add_message(
            session_id=session_id,
            role="assistant",
            content=ai_response,
        )

        return ChatMessageResponse(
            message=ai_response,
            session_id=session_id,
        )

    except Exception as e:
        logger.error(f"Error in chat: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to generate AI response: {str(e)}",
        )


@router.get("/stories/{session_id}/messages", response_model=ChatHistoryResponse)
async def get_chat_history(
    session_id: str,
    current_user: User = Depends(require_uncle_mat),
):
    """
    Get chat history for a session.

    Args:
        session_id: Chat session ID
        current_user: Current authenticated user

    Returns:
        Chat history

    Raises:
        HTTPException: If session not found
    """
    session = chat_service.get_session(session_id)

    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Chat session not found",
        )

    # Verify ownership
    if str(current_user.id) != session["user_id"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only view your own chat sessions",
        )

    messages = chat_service.get_messages(session_id)

    return ChatHistoryResponse(
        session_id=session_id,
        messages=[ChatMessage(**msg) for msg in messages],
        story_type=session["story_type"],
        created_at=session["created_at"].isoformat(),
    )


@router.delete("/stories/{session_id}")
async def delete_chat_session(
    session_id: str,
    current_user: User = Depends(require_uncle_mat),
):
    """
    Delete a chat session.

    Args:
        session_id: Chat session ID
        current_user: Current authenticated user

    Returns:
        Success message

    Raises:
        HTTPException: If session not found or unauthorized
    """
    session = chat_service.get_session(session_id)

    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Chat session not found",
        )

    # Verify ownership
    if str(current_user.id) != session["user_id"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only delete your own chat sessions",
        )

    chat_service.delete_session(session_id)

    return {"message": "Chat session deleted successfully"}
