"""
Learning Activity Generator Service
Creates educational activities for learning sessions.
"""
import logging
from typing import List, Optional
from uuid import UUID

from sqlalchemy.orm import Session

from ..models import LearningActivity, LearningSession, Blank
from ..models.enums import ActivityType, BlankType
from ..services.educational_content_service import EducationalContentService
from ..integrations.claude_client import ClaudeClient

logger = logging.getLogger(__name__)


class ActivityService:
    """Service for generating and managing learning activities."""

    def __init__(self, claude_client: Optional[ClaudeClient] = None):
        """
        Initialize activity service.

        Args:
            claude_client: Claude API client (creates new one if not provided)
        """
        self.educational_service = EducationalContentService(claude_client)

    async def create_activities_for_session(
        self,
        db: Session,
        session_id: UUID,
    ) -> List[LearningActivity]:
        """
        Create learning activities for all blanks in a session.

        For each blank in the session, creates multiple activities:
        - Definition activity
        - Examples activity
        - Mini-game activity (if applicable)
        - Relational challenge (for relational blanks)

        Args:
            db: Database session
            session_id: Learning session ID

        Returns:
            List of created LearningActivity objects

        Raises:
            ValueError: If session not found or blanks not found
        """
        # Get session and its blanks
        session = (
            db.query(LearningSession).filter(LearningSession.id == session_id).first()
        )
        if not session:
            raise ValueError(f"Learning session {session_id} not found")

        # Get all blanks for this session
        blanks = db.query(Blank).filter(Blank.id.in_(session.blank_ids)).all()
        if len(blanks) != len(session.blank_ids):
            raise ValueError(
                f"Not all blanks found. Expected {len(session.blank_ids)}, "
                f"got {len(blanks)}"
            )

        # Create activities for each blank
        all_activities = []
        for blank in blanks:
            activities = await self._create_activities_for_blank(
                db=db,
                session_id=session_id,
                blank=blank,
            )
            all_activities.extend(activities)

        logger.info(
            f"Created {len(all_activities)} activities for session {session_id} "
            f"({len(blanks)} blanks)"
        )

        return all_activities

    async def _create_activities_for_blank(
        self,
        db: Session,
        session_id: UUID,
        blank: Blank,
    ) -> List[LearningActivity]:
        """
        Create all activities for a single blank.

        Args:
            db: Database session
            session_id: Learning session ID
            blank: Blank to create activities for

        Returns:
            List of created LearningActivity objects
        """
        activities = []

        # Generate educational content
        content = await self.educational_service.generate_content(
            blank_type=blank.blank_type,
            original_word=blank.original_word,
            reference_word=blank.reference_word,
        )

        # 1. Definition Activity
        definition_activity = self._create_definition_activity(
            db=db,
            session_id=session_id,
            blank=blank,
            content=content,
        )
        activities.append(definition_activity)

        # 2. Examples Activity
        examples_activity = self._create_examples_activity(
            db=db,
            session_id=session_id,
            blank=blank,
            content=content,
        )
        activities.append(examples_activity)

        # 3. Mini-game (if applicable)
        if content.get("mini_game_type"):
            mini_game_activity = self._create_mini_game_activity(
                db=db,
                session_id=session_id,
                blank=blank,
                content=content,
            )
            activities.append(mini_game_activity)

        # 4. Relational challenge (for relational blanks)
        if blank.is_relational():
            relational_activity = self._create_relational_challenge(
                db=db,
                session_id=session_id,
                blank=blank,
                content=content,
            )
            activities.append(relational_activity)

        db.commit()

        return activities

    def _create_definition_activity(
        self,
        db: Session,
        session_id: UUID,
        blank: Blank,
        content: dict,
    ) -> LearningActivity:
        """Create a definition activity."""
        activity = LearningActivity(
            session_id=session_id,
            blank_id=blank.id,
            activity_type=ActivityType.DEFINITION,
            blank_type=blank.blank_type,
            activity_data={
                "definition": content.get("definition", ""),
                "blank_type": blank.blank_type.value,
                "reference_word": blank.reference_word,
            },
        )

        db.add(activity)
        return activity

    def _create_examples_activity(
        self,
        db: Session,
        session_id: UUID,
        blank: Blank,
        content: dict,
    ) -> LearningActivity:
        """Create an examples activity."""
        activity = LearningActivity(
            session_id=session_id,
            blank_id=blank.id,
            activity_type=ActivityType.EXAMPLES,
            blank_type=blank.blank_type,
            activity_data={
                "examples": content.get("examples", []),
                "blank_type": blank.blank_type.value,
                "reference_word": blank.reference_word,
            },
        )

        db.add(activity)
        return activity

    def _create_mini_game_activity(
        self,
        db: Session,
        session_id: UUID,
        blank: Blank,
        content: dict,
    ) -> LearningActivity:
        """Create a mini-game activity."""
        activity = LearningActivity(
            session_id=session_id,
            blank_id=blank.id,
            activity_type=ActivityType.MINI_GAME,
            blank_type=blank.blank_type,
            activity_data={
                "game_type": content.get("mini_game_type", ""),
                "game_data": content.get("mini_game_data", {}),
                "blank_type": blank.blank_type.value,
                "reference_word": blank.reference_word,
            },
        )

        db.add(activity)
        return activity

    def _create_relational_challenge(
        self,
        db: Session,
        session_id: UUID,
        blank: Blank,
        content: dict,
    ) -> LearningActivity:
        """Create a relational challenge activity."""
        activity = LearningActivity(
            session_id=session_id,
            blank_id=blank.id,
            activity_type=ActivityType.RELATIONAL_CHALLENGE,
            blank_type=blank.blank_type,
            activity_data={
                "reference_word": blank.reference_word,
                "relationship": blank.blank_type.value,
                "challenge_text": self._get_relational_challenge_text(
                    blank.blank_type, blank.reference_word
                ),
                "hints": content.get("examples", [])[:3],  # First 3 examples as hints
            },
        )

        db.add(activity)
        return activity

    def _get_relational_challenge_text(
        self,
        blank_type: BlankType,
        reference_word: Optional[str],
    ) -> str:
        """Get challenge text for relational activities."""
        if blank_type == BlankType.RHYME:
            return f"Can you think of a word that rhymes with '{reference_word}'?"
        elif blank_type == BlankType.HOMOPHONE:
            return f"Can you think of a word that sounds like '{reference_word}'?"
        elif blank_type == BlankType.SYNONYM:
            return f"Can you think of a word that means the same as '{reference_word}'?"
        elif blank_type == BlankType.ANTONYM:
            return f"Can you think of a word that is opposite to '{reference_word}'?"
        else:
            return f"Can you think of a word related to '{reference_word}'?"

    @staticmethod
    def get_activities_for_session(
        db: Session,
        session_id: UUID,
    ) -> List[LearningActivity]:
        """
        Get all activities for a learning session.

        Args:
            db: Database session
            session_id: Learning session ID

        Returns:
            List of LearningActivity objects ordered by blank position
        """
        activities = (
            db.query(LearningActivity)
            .filter(LearningActivity.session_id == session_id)
            .join(Blank)
            .order_by(Blank.position_in_story, LearningActivity.activity_type)
            .all()
        )

        return activities

    @staticmethod
    def get_activity(
        db: Session,
        activity_id: UUID,
    ) -> Optional[LearningActivity]:
        """
        Get a learning activity by ID.

        Args:
            db: Database session
            activity_id: Activity ID

        Returns:
            LearningActivity or None if not found
        """
        return (
            db.query(LearningActivity)
            .filter(LearningActivity.id == activity_id)
            .first()
        )

    @staticmethod
    def get_next_pending_activity(
        db: Session,
        session_id: UUID,
    ) -> Optional[LearningActivity]:
        """
        Get the next pending activity in a session.

        Args:
            db: Database session
            session_id: Learning session ID

        Returns:
            Next pending LearningActivity or None if all complete
        """
        activity = (
            db.query(LearningActivity)
            .filter(
                LearningActivity.session_id == session_id,
                LearningActivity.completion_status == "pending",
            )
            .join(Blank)
            .order_by(Blank.position_in_story, LearningActivity.activity_type)
            .first()
        )

        return activity
