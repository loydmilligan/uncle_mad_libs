"""Story generation and management service."""
import logging
from typing import Optional
from uuid import UUID

from sqlalchemy.orm import Session

from ..integrations.claude_client import claude_client
from ..models.story import Story
from ..models.enums import StoryStatus, StoryType
from ..models.user import User
from ..models.group import Group

logger = logging.getLogger(__name__)


class StoryService:
    """Service for story generation and management."""

    @staticmethod
    def create_story(
        db: Session,
        group_id: UUID,
        created_by: UUID,
        title: str,
        story_type: StoryType,
        story_text: str,
        story_elements: dict,
    ) -> Story:
        """
        Create a new story.

        Args:
            db: Database session
            group_id: Group ID
            created_by: Creator user ID
            title: Story title
            story_type: Type of story
            story_text: Story content
            story_elements: Structured story elements

        Returns:
            Created Story instance
        """
        story = Story(
            group_id=group_id,
            created_by=created_by,
            title=title,
            story_type=story_type,
            story_text=story_text,
            story_elements=story_elements,
            status=StoryStatus.DRAFT,
        )

        db.add(story)
        db.commit()
        db.refresh(story)

        logger.info(f"Created story {story.id} by user {created_by}")
        return story

    @staticmethod
    def get_story(db: Session, story_id: UUID) -> Optional[Story]:
        """Get a story by ID."""
        return db.query(Story).filter(Story.id == story_id).first()

    @staticmethod
    def get_stories_by_group(
        db: Session,
        group_id: UUID,
        status: Optional[StoryStatus] = None,
        limit: int = 50,
        offset: int = 0,
    ) -> list[Story]:
        """Get stories for a group."""
        query = db.query(Story).filter(Story.group_id == group_id)

        if status:
            query = query.filter(Story.status == status)

        return query.order_by(Story.created_at.desc()).offset(offset).limit(limit).all()

    @staticmethod
    def get_stories_by_user(
        db: Session,
        user_id: UUID,
        status: Optional[StoryStatus] = None,
        limit: int = 50,
        offset: int = 0,
    ) -> list[Story]:
        """Get stories created by a user."""
        query = db.query(Story).filter(Story.created_by == user_id)

        if status:
            query = query.filter(Story.status == status)

        return query.order_by(Story.created_at.desc()).offset(offset).limit(limit).all()

    @staticmethod
    def update_story(
        db: Session,
        story_id: UUID,
        title: Optional[str] = None,
        story_text: Optional[str] = None,
        story_elements: Optional[dict] = None,
    ) -> Optional[Story]:
        """
        Update a story.

        Args:
            db: Database session
            story_id: Story ID
            title: New title (optional)
            story_text: New story text (optional)
            story_elements: New story elements (optional)

        Returns:
            Updated Story or None if not found
        """
        story = StoryService.get_story(db, story_id)
        if not story:
            return None

        if not story.can_edit():
            raise ValueError("Cannot edit a finalized story")

        if title is not None:
            story.title = title
        if story_text is not None:
            story.story_text = story_text
        if story_elements is not None:
            story.story_elements = story_elements

        db.commit()
        db.refresh(story)

        logger.info(f"Updated story {story_id}")
        return story

    @staticmethod
    def finalize_story(db: Session, story_id: UUID) -> Optional[Story]:
        """
        Finalize a story (mark as ready for madlibization).

        Args:
            db: Database session
            story_id: Story ID

        Returns:
            Finalized Story or None if not found
        """
        story = StoryService.get_story(db, story_id)
        if not story:
            return None

        if not story.can_edit():
            raise ValueError("Story is already finalized")

        if not story.validate_elements():
            raise ValueError("Story elements are incomplete or invalid")

        story.finalize()
        db.commit()
        db.refresh(story)

        logger.info(f"Finalized story {story_id}")
        return story

    @staticmethod
    def delete_story(db: Session, story_id: UUID) -> bool:
        """
        Delete a story.

        Args:
            db: Database session
            story_id: Story ID

        Returns:
            True if deleted, False if not found
        """
        story = StoryService.get_story(db, story_id)
        if not story:
            return False

        db.delete(story)
        db.commit()

        logger.info(f"Deleted story {story_id}")
        return True

    @staticmethod
    async def generate_story_with_ai(
        story_type: StoryType,
        requirements: dict,
        conversation_history: Optional[list] = None,
    ) -> str:
        """
        Generate a story using AI.

        Args:
            story_type: Type of story to generate
            requirements: Story requirements (themes, characters, etc.)
            conversation_history: Previous chat messages

        Returns:
            Generated story text
        """
        try:
            story_text = await claude_client.generate_story_async(
                story_type=story_type.value,
                requirements=requirements,
                conversation_history=conversation_history,
            )
            return story_text
        except Exception as e:
            logger.error(f"Error generating story with AI: {e}", exc_info=True)
            raise

    @staticmethod
    def extract_story_elements(story_text: str) -> dict:
        """
        Extract structured elements from story text using AI.

        Args:
            story_text: The story content

        Returns:
            Dictionary with story elements
        """
        try:
            elements = claude_client.extract_story_elements(story_text)
            return elements
        except Exception as e:
            logger.error(f"Error extracting story elements: {e}", exc_info=True)
            # Return default structure on error
            return {
                "characters": [],
                "setting": {"time": "", "place": "", "atmosphere": ""},
                "plot": {"beginning": "", "middle": "", "end": ""},
                "moral": "",
                "style": "",
                "themes": []
            }

    @staticmethod
    def search_stories(
        db: Session,
        search_query: Optional[str] = None,
        group_id: Optional[UUID] = None,
        status: Optional[StoryStatus] = None,
        story_type: Optional[StoryType] = None,
        limit: int = 50,
        offset: int = 0,
    ) -> tuple[list[Story], int]:
        """
        Search stories with filters.

        Args:
            db: Database session
            search_query: Text search in title
            group_id: Filter by group
            status: Filter by status
            story_type: Filter by type
            limit: Results limit
            offset: Results offset

        Returns:
            Tuple of (stories list, total count)
        """
        query = db.query(Story)

        if group_id:
            query = query.filter(Story.group_id == group_id)
        if status:
            query = query.filter(Story.status == status)
        if story_type:
            query = query.filter(Story.story_type == story_type)
        if search_query:
            query = query.filter(Story.title.ilike(f"%{search_query}%"))

        total = query.count()
        stories = query.order_by(Story.created_at.desc()).offset(offset).limit(limit).all()

        return stories, total


story_service = StoryService()
