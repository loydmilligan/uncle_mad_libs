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
    RegenerateStoryRequest,
    RegenerateFieldRequest,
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
        # DEBUG: Log the incoming request
        logger.debug(f"Incoming chat request - session_id: {request.session_id}, message: {request.message[:50]}...")

        # Get group_id - use provided or get user's first group
        group_id = request.group_id
        if not group_id:
            # Get user's first group as default
            from ...models import GroupMember
            member = db.query(GroupMember).filter(GroupMember.user_id == current_user.id).first()
            if not member:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="No group found. Please create or join a group first.",
                )
            group_id = member.group_id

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
                group_id=group_id,
            )

        # Add user message to session
        chat_service.add_message(
            session_id=session_id,
            role="user",
            content=request.message,
        )

        # Get conversation history
        conversation_history = chat_service.get_conversation_history(session_id)

        # Check if user wants to review the story
        if request.message.strip().lower() in ['review', '/review', 'review story']:
            # Extract story elements from the conversation
            # Get the last assistant message (the story)
            messages = chat_service.get_messages(session_id)
            story_text = None
            for msg in reversed(messages):
                if msg['role'] == 'assistant' and len(msg['content']) > 200:
                    story_text = msg['content']
                    break

            if story_text:
                # Extract structured elements (including title and clean story_text)
                story_elements = story_service.extract_story_elements(story_text)

                # Extract title and clean story text from story_elements
                title = story_elements.get('title', 'Untitled Story')
                # Use the AI-extracted clean story text, falling back to original
                clean_story_text = story_elements.pop('story_text', None) or story_text

                # Store elements and title in session metadata
                chat_service.update_metadata(session_id, {
                    'story_text': clean_story_text,  # Use clean version
                    'story_elements': story_elements,
                    'title': title,
                    'ready_for_review': True
                })

                # Create a formatted response
                ai_response = "Great! I've extracted the story elements. You can now move to the Review tab to see and edit:\n\n"
                ai_response += f"✓ Title: \"{title}\"\n"
                ai_response += f"✓ Characters ({len(story_elements.get('characters', []))} found)\n"
                ai_response += f"✓ Setting\n"
                ai_response += f"✓ Plot structure\n"
                ai_response += f"✓ Moral\n\n"
                ai_response += "Click the '2. Review Story' tab above to continue!"
            else:
                ai_response = "I don't see a complete story yet. Please let me generate a story first before reviewing."
        else:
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

        # Get session metadata (includes story elements if extracted)
        session_metadata = chat_service.get_session(session_id).get('metadata', {})

        return ChatMessageResponse(
            message=ai_response,
            session_id=session_id,
            metadata=session_metadata if session_metadata else None,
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


@router.post("/stories/regenerate")
async def regenerate_story(
    request: RegenerateStoryRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_uncle_mat),
):
    """
    Regenerate a story with updated metadata.

    Args:
        request: Regeneration request with story details

    Returns:
        Regenerated story text
    """
    from ...integrations.claude_client import claude_client

    try:
        new_story_text = await claude_client.regenerate_story_with_metadata(
            original_story=request.story_text,
            current_metadata=request.metadata,
            changed_fields=request.changed_fields,
        )

        return {"storyText": new_story_text}
    except Exception as e:
        logger.error(f"Error regenerating story: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to regenerate story: {str(e)}",
        )


@router.post("/stories/regenerate-field")
async def regenerate_metadata_field(
    request: RegenerateFieldRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_uncle_mat),
):
    """
    Regenerate a single metadata field using AI.

    Args:
        request: Field regeneration request

    Returns:
        New value for the specified field
    """
    from ...integrations.claude_client import claude_client

    if request.field_name not in ['characters', 'setting', 'plot', 'moral']:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid field name: {request.field_name}. Must be one of: characters, setting, plot, moral",
        )

    try:
        new_value = await claude_client.regenerate_metadata_field(
            story_text=request.story_text,
            field_name=request.field_name,
            current_metadata=request.current_metadata,
        )

        return {"fieldName": request.field_name, "value": new_value}
    except Exception as e:
        logger.error(f"Error regenerating {request.field_name}: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to regenerate {request.field_name}: {str(e)}",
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
