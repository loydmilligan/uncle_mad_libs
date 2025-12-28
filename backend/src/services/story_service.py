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
        group_id: Optional[UUID],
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
            group_id: Group ID (optional)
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
        group_id: Optional[UUID] = None,
        title: Optional[str] = None,
        story_text: Optional[str] = None,
        story_elements: Optional[dict] = None,
    ) -> Optional[Story]:
        """
        Update a story.

        Args:
            db: Database session
            story_id: Story ID
            group_id: New group ID (optional, can be set even on finalized stories)
            title: New title (optional)
            story_text: New story text (optional)
            story_elements: New story elements (optional)

        Returns:
            Updated Story or None if not found
        """
        story = StoryService.get_story(db, story_id)
        if not story:
            return None

        # Group can be assigned even to finalized stories
        if group_id is not None:
            story.group_id = group_id

        # Content changes require story to be in draft status
        if title is not None or story_text is not None or story_elements is not None:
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
                "title": "Untitled Story",
                "characters": [],
                "setting": {"time": "", "place": "", "atmosphere": ""},
                "plot": {"beginning": "", "middle": "", "end": ""},
                "moral": "",
                "style": "",
                "themes": []
            }

    @staticmethod
    def get_workbench_stories(
        db: Session,
        user_id: UUID,
        group_id: Optional[UUID] = None,
        limit: int = 50,
        offset: int = 0,
    ) -> tuple[list[Story], int]:
        """
        Get stories for the Uncle Mat's workbench.

        Returns stories that are either:
        - In DRAFT status (being written)
        - In FINALIZED status but not yet madlibized

        Args:
            db: Database session
            user_id: Creator user ID
            group_id: Optional group filter
            limit: Results limit
            offset: Results offset

        Returns:
            Tuple of (stories list, total count)
        """
        from sqlalchemy import or_, and_
        from sqlalchemy.orm import aliased
        from ..models.madlib import MadLib

        # Subquery to find story IDs that have madlibs
        stories_with_madlibs = db.query(MadLib.story_id).distinct().subquery()

        # Build base query for user's stories
        query = db.query(Story).filter(Story.created_by == user_id)

        # Filter: DRAFT or (FINALIZED and no madlib)
        query = query.filter(
            or_(
                Story.status == StoryStatus.DRAFT,
                and_(
                    Story.status == StoryStatus.FINALIZED,
                    ~Story.id.in_(db.query(stories_with_madlibs))
                )
            )
        )

        if group_id:
            query = query.filter(Story.group_id == group_id)

        total = query.count()
        stories = query.order_by(Story.created_at.desc()).offset(offset).limit(limit).all()

        return stories, total

    @staticmethod
    def search_stories(
        db: Session,
        search_query: Optional[str] = None,
        user_id: Optional[UUID] = None,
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
            user_id: Filter by creator user ID
            group_id: Filter by group
            status: Filter by status
            story_type: Filter by type
            limit: Results limit
            offset: Results offset

        Returns:
            Tuple of (stories list, total count)
        """
        query = db.query(Story)

        if user_id:
            query = query.filter(Story.created_by == user_id)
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

    # =====================
    # Story Activation Methods
    # =====================

    @staticmethod
    def activate_story(db: Session, story_id: UUID, user_id: UUID) -> Story:
        """
        Activate a story for its group (make it the current active story).

        Only Uncle Mats can activate stories. A story must be at least MADLIBIZED
        to be activated. Any previously active story for the group is deactivated.

        Args:
            db: Database session
            story_id: Story to activate
            user_id: User requesting activation (must be Uncle Mat)

        Returns:
            Activated Story

        Raises:
            ValueError: If story doesn't exist, isn't ready, or user lacks permission
        """
        story = StoryService.get_story(db, story_id)
        if not story:
            raise ValueError("Story not found")

        if not story.group_id:
            raise ValueError("Story must belong to a group to be activated")

        # Check story is ready for Libber interaction
        if story.status not in (StoryStatus.MADLIBIZED, StoryStatus.COMPLETED):
            raise ValueError(
                f"Story must be madlibized to be activated. Current status: {story.status.value}"
            )

        # Verify user has permission (is Uncle Mat in the group)
        user = db.query(User).filter(User.id == user_id).first()
        if not user:
            raise ValueError("User not found")

        from ..models.group_member import GroupMember
        from ..models.enums import UserRole, GroupMemberStatus

        membership = db.query(GroupMember).filter(
            GroupMember.group_id == story.group_id,
            GroupMember.user_id == user_id,
            GroupMember.status == GroupMemberStatus.ACTIVE,
        ).first()

        if not membership or user.role != UserRole.UNCLE_MAT:
            raise ValueError("Only active Uncle Mat members can activate stories")

        # Get the group and set this as active story
        group = db.query(Group).filter(Group.id == story.group_id).first()
        if not group:
            raise ValueError("Group not found")

        # Set the new active story (this replaces any previous active story)
        group.active_story_id = story.id

        # Mark activation time if first activation
        story.activate()

        db.commit()
        db.refresh(story)
        db.refresh(group)

        logger.info(
            f"Activated story {story_id} for group {story.group_id} by user {user_id}"
        )
        return story

    @staticmethod
    def deactivate_story(db: Session, story_id: UUID, user_id: UUID) -> Story:
        """
        Deactivate a story (remove it as the active story for its group).

        Args:
            db: Database session
            story_id: Story to deactivate
            user_id: User requesting deactivation

        Returns:
            Deactivated Story

        Raises:
            ValueError: If story doesn't exist or isn't currently active
        """
        story = StoryService.get_story(db, story_id)
        if not story:
            raise ValueError("Story not found")

        if not story.group_id:
            raise ValueError("Story must belong to a group")

        group = db.query(Group).filter(Group.id == story.group_id).first()
        if not group:
            raise ValueError("Group not found")

        if group.active_story_id != story_id:
            raise ValueError("Story is not currently active")

        # Clear the active story
        group.active_story_id = None

        db.commit()
        db.refresh(story)
        db.refresh(group)

        logger.info(
            f"Deactivated story {story_id} for group {story.group_id} by user {user_id}"
        )
        return story

    @staticmethod
    def get_active_story(db: Session, group_id: UUID) -> Optional[Story]:
        """
        Get the currently active story for a group.

        Args:
            db: Database session
            group_id: Group ID

        Returns:
            Active Story or None if no story is active
        """
        group = db.query(Group).filter(Group.id == group_id).first()
        if not group or not group.active_story_id:
            return None

        return StoryService.get_story(db, group.active_story_id)

    @staticmethod
    def set_active_story(
        db: Session,
        group_id: UUID,
        story_id: Optional[UUID],
        user_id: UUID,
    ) -> Optional[Story]:
        """
        Set the active story for a group.

        When a story is made active, its state is preserved exactly as-is.
        When a story is deactivated, its state is frozen and will resume
        from that point if made active again.

        Args:
            db: Database session
            group_id: Group ID
            story_id: Story ID to set as active, or None to clear
            user_id: User making the change (for audit)

        Returns:
            The newly active Story, or None if cleared

        Raises:
            ValueError: If story doesn't belong to this group or is not submitted
        """
        group = db.query(Group).filter(Group.id == group_id).first()
        if not group:
            raise ValueError(f"Group {group_id} not found")

        # If clearing active story
        if story_id is None:
            old_active_id = group.active_story_id
            group.active_story_id = None
            db.commit()
            logger.info(
                f"Cleared active story for group {group_id}. "
                f"Previous active: {old_active_id}"
            )
            return None

        # Validate the story belongs to this group and is submitted
        story = StoryService.get_story(db, story_id)
        if not story:
            raise ValueError(f"Story {story_id} not found")

        if story.group_id != group_id:
            raise ValueError(f"Story {story_id} does not belong to group {group_id}")

        # Story must be madlibized (submitted) to be activatable
        if story.status.value not in ['madlibized', 'active', 'completed']:
            raise ValueError(
                f"Story must be submitted (madlibized) to be set as active. "
                f"Current status: {story.status.value}"
            )

        # Set the new active story
        old_active_id = group.active_story_id
        group.active_story_id = story_id
        db.commit()
        db.refresh(story)

        logger.info(
            f"Set active story for group {group_id} to {story_id}. "
            f"Previous active: {old_active_id}. Changed by user {user_id}"
        )
        return story

    @staticmethod
    def get_libber_stories(
        db: Session,
        user_id: UUID,
        include_inactive: bool = False,
        limit: int = 50,
        offset: int = 0,
    ) -> tuple[list[dict], int]:
        """
        Get stories available to a Libber.

        Returns stories from groups the Libber belongs to, with indication
        of which story is active (editable) vs viewable only.

        Args:
            db: Database session
            user_id: Libber user ID
            include_inactive: Include completed/inactive stories
            limit: Results limit
            offset: Results offset

        Returns:
            Tuple of (stories with metadata, total count)
        """
        from ..models.group_member import GroupMember
        from ..models.enums import GroupMemberStatus

        # Get groups the user belongs to
        memberships = db.query(GroupMember).filter(
            GroupMember.user_id == user_id,
            GroupMember.status == GroupMemberStatus.ACTIVE,
        ).all()

        if not memberships:
            return [], 0

        group_ids = [m.group_id for m in memberships]

        # Get active story IDs for these groups
        groups = db.query(Group).filter(Group.id.in_(group_ids)).all()
        active_story_ids = {g.active_story_id for g in groups if g.active_story_id}

        # Build query for stories
        query = db.query(Story).filter(
            Story.group_id.in_(group_ids),
            Story.status.in_([StoryStatus.MADLIBIZED, StoryStatus.COMPLETED]),
        )

        if not include_inactive:
            # Only get active stories
            if active_story_ids:
                query = query.filter(Story.id.in_(active_story_ids))
            else:
                return [], 0

        total = query.count()
        stories = query.order_by(Story.created_at.desc()).offset(offset).limit(limit).all()

        # Add metadata about active/editable status
        result = []
        for story in stories:
            result.append({
                "story": story,
                "is_active": story.id in active_story_ids,
                "can_interact": story.id in active_story_ids,
                "can_view": True,
            })

        return result, total

    @staticmethod
    def can_libber_interact_with_story(
        db: Session,
        story_id: UUID,
        user_id: UUID,
    ) -> bool:
        """
        Check if a Libber can interact (fill blanks) with a story.

        Args:
            db: Database session
            story_id: Story ID
            user_id: Libber user ID

        Returns:
            True if Libber can interact, False otherwise
        """
        story = StoryService.get_story(db, story_id)
        if not story or not story.group_id:
            return False

        # Check if user is in the group
        from ..models.group_member import GroupMember
        from ..models.enums import GroupMemberStatus

        membership = db.query(GroupMember).filter(
            GroupMember.group_id == story.group_id,
            GroupMember.user_id == user_id,
            GroupMember.status == GroupMemberStatus.ACTIVE,
        ).first()

        if not membership:
            return False

        # Check if story is active
        return story.can_libber_interact()


story_service = StoryService()
