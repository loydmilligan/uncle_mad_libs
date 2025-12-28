"""
MadLib Service for creating and managing mad libs.

Handles CRUD operations, story analysis, and blank management.
"""
import logging
from datetime import datetime
from typing import Optional
from uuid import UUID

from sqlalchemy import desc, func
from sqlalchemy.orm import Session

from ..integrations.claude_client import ClaudeClient
from ..config import settings
from ..models import MadLib, Blank, Story
from ..models.enums import MadLibStatus, BlankType, StoryStatus
from ..utils.context_matcher import process_ai_suggestions, VerifiedBlank
from .notification_stub import NotificationStub

logger = logging.getLogger(__name__)


class MadLibService:
    """Service for managing mad libs."""

    @staticmethod
    def create_madlib(
        db: Session,
        story_id: UUID,
        group_id: UUID,
        submitted_by: UUID,
    ) -> MadLib:
        """
        Create a new mad lib from a finalized story.

        Args:
            db: Database session
            story_id: ID of the finalized story
            group_id: ID of the group
            submitted_by: ID of the Uncle Mat creating the mad lib

        Returns:
            Created MadLib

        Raises:
            ValueError: If story is not finalized or mad lib already exists
        """
        # Check story exists and is finalized
        story = db.query(Story).filter(Story.id == story_id).first()
        if not story:
            raise ValueError(f"Story {story_id} not found")

        if not story.is_finalized():
            raise ValueError("Can only create mad lib from finalized story")

        # Check if mad lib already exists for this story
        existing = db.query(MadLib).filter(MadLib.story_id == story_id).first()
        if existing:
            raise ValueError(f"Mad lib already exists for this story|{existing.id}")

        # Create mad lib
        madlib = MadLib(
            story_id=story_id,
            group_id=group_id,
            submitted_by=submitted_by,
            status=MadLibStatus.DRAFT,
        )

        db.add(madlib)
        db.commit()
        db.refresh(madlib)

        logger.info(f"Created mad lib {madlib.id} from story {story_id}")
        return madlib

    @staticmethod
    def get_madlib(db: Session, madlib_id: UUID) -> Optional[MadLib]:
        """
        Get a mad lib by ID.

        Args:
            db: Database session
            madlib_id: Mad lib ID

        Returns:
            MadLib or None if not found
        """
        return db.query(MadLib).filter(MadLib.id == madlib_id).first()

    @staticmethod
    def get_madlib_by_story(db: Session, story_id: UUID) -> Optional[MadLib]:
        """
        Get mad lib for a specific story.

        Args:
            db: Database session
            story_id: Story ID

        Returns:
            MadLib or None if not found
        """
        return db.query(MadLib).filter(MadLib.story_id == story_id).first()

    @staticmethod
    async def submit_madlib(db: Session, madlib_id: UUID) -> MadLib:
        """
        Submit mad lib to make it available to Libbers.

        Triggers notification to all Libbers in the group that new blanks
        are available for them to fill.

        Args:
            db: Database session
            madlib_id: Mad lib ID

        Returns:
            Updated MadLib

        Raises:
            ValueError: If mad lib not found or validation fails
        """
        madlib = MadLibService.get_madlib(db, madlib_id)
        if not madlib:
            raise ValueError(f"Mad lib {madlib_id} not found")

        # Validate and submit
        madlib.submit()  # This validates minimum 3 blanks

        # Update story status and group_id
        story = madlib.story
        if story.status == StoryStatus.FINALIZED:
            story.status = StoryStatus.MADLIBIZED

        # Ensure story has the group_id from the madlib
        if not story.group_id and madlib.group_id:
            story.group_id = madlib.group_id
            logger.info(f"Updated story {story.id} group_id to {madlib.group_id}")

        db.commit()
        db.refresh(madlib)

        # Trigger notification to Libbers (Phase 10 - stub for now)
        await NotificationStub.notify_libbers_new_blanks(
            group_id=madlib.group_id,
            madlib_id=madlib.id,
            story_title=story.title,
            blank_count=madlib.total_blanks,
        )

        logger.info(
            f"Submitted mad lib {madlib_id} with {madlib.total_blanks} blanks. "
            f"Notification triggered for group {madlib.group_id}."
        )
        return madlib

    @staticmethod
    def list_madlibs(
        db: Session,
        group_id: Optional[UUID] = None,
        status: Optional[MadLibStatus] = None,
        limit: int = 50,
        offset: int = 0,
    ) -> tuple[list[MadLib], int]:
        """
        List mad libs with optional filters.

        Args:
            db: Database session
            group_id: Filter by group
            status: Filter by status
            limit: Maximum results
            offset: Pagination offset

        Returns:
            Tuple of (mad libs list, total count)
        """
        query = db.query(MadLib)

        if group_id:
            query = query.filter(MadLib.group_id == group_id)

        if status:
            query = query.filter(MadLib.status == status)

        total = query.count()

        madlibs = (
            query.order_by(desc(MadLib.created_at))
            .limit(limit)
            .offset(offset)
            .all()
        )

        return (madlibs, total)

    @staticmethod
    async def analyze_story_for_blanks(
        story: Story,
        claude_client: Optional[ClaudeClient] = None,
    ) -> list[VerifiedBlank]:
        """
        Analyze a story to identify potential blank positions using Claude AI via OpenRouter.

        This method uses a context-based approach where the AI provides surrounding
        context for each word instead of position numbers. The context is then used
        to reliably locate the exact character positions in the story.

        Args:
            story: The story to analyze
            claude_client: Claude API client (creates new one if not provided)

        Returns:
            List of VerifiedBlank suggestions with verified character positions

        Example return:
            [
                {
                    "id": "blank-11",
                    "word_index": 11,
                    "char_start": 52,
                    "char_end": 57,
                    "original_word": "brave",
                    "blank_type": "adjective",
                    "context_before": "there lived a",
                    "context_after": "knight who",
                    "hint": "a word describing courage",
                    "reference_word": None,
                    "reference_word_index": None,
                    "confidence": 1.0
                }
            ]
        """
        # Use madlib-specific model from settings
        client = claude_client or ClaudeClient(model=settings.OPENROUTER_MADLIB_MODEL)

        # Updated prompt: asks for CONTEXT instead of positions
        # This is more reliable because LLMs cannot accurately count positions
        system_prompt = """You are an educational content expert helping create interactive mad libs for children aged 5-10.

Your task is to analyze a story and identify 10-20 words that would make good educational blanks.

IMPORTANT: Do NOT try to count word positions. Instead, provide the EXACT surrounding context for each word.

You MUST suggest blanks of these types:
1. Traditional parts of speech: noun, proper_noun, verb, adjective, adverb, interjection, interrogative
2. Relational blanks (reference other words in the story):
   - rhyme: word that rhymes with another word in the story
   - homophone: word that sounds like another word in the story
   - synonym: word that means the same as another word in the story
   - antonym: word that is opposite of another word in the story

Respond ONLY with a JSON array in this exact format:
[
    {
        "original_word": "brave",
        "blank_type": "adjective",
        "context_before": "there lived a",
        "context_after": "knight who",
        "hint": "a word describing courage",
        "reference_word": null
    },
    {
        "original_word": "castle",
        "blank_type": "rhyme",
        "context_before": "approached the tall",
        "context_after": "on the hill",
        "hint": "rhymes with 'hassle'",
        "reference_word": "hassle"
    }
]

Guidelines:
- context_before: 2-5 words IMMEDIATELY before the target word (EXACT quote from story)
- context_after: 2-5 words IMMEDIATELY after the target word (EXACT quote from story)
- The context MUST be exact quotes from the story
- Do NOT include position numbers - they will be calculated automatically
- For relational blanks, reference_word should be a word from the story"""

        user_prompt = f"""Story Title: {story.title}

Story Text:
{story.story_text}

Analyze this story and suggest 10-20 blanks. Include a mix of traditional parts of speech AND relational blanks (rhyme, homophone, synonym, antonym).

Remember:
- context_before and context_after must be EXACT quotes from the story
- For relational blanks, reference_word must be a word that appears in the story"""

        try:
            response = await client.create_message_async(
                messages=[{"role": "user", "content": user_prompt}],
                system=system_prompt,
                temperature=0.7,
                max_tokens=2000,
            )

            # Extract content from OpenRouter/OpenAI-compatible response
            # Response format: {"choices": [{"message": {"content": "..."}}]}
            content = response["choices"][0]["message"]["content"]
            if not content:
                raise ValueError("Empty response from AI")

            content = content.strip()

            # Parse JSON response
            import json

            # Extract JSON from markdown code blocks if present
            if content.startswith("```"):
                content = content.split("```")[1]
                if content.startswith("json"):
                    content = content[4:]
                content = content.strip()

            ai_suggestions = json.loads(content)

            logger.info(f"AI returned {len(ai_suggestions)} raw suggestions for story {story.id}")

            # Process AI suggestions through context matcher to get verified positions
            verified_blanks = process_ai_suggestions(story.story_text, ai_suggestions)

            logger.info(
                f"Analyzed story {story.id}: {len(verified_blanks)} verified blanks "
                f"from {len(ai_suggestions)} AI suggestions"
            )

            return verified_blanks

        except Exception as e:
            logger.error(f"Error analyzing story for blanks: {e}")
            raise ValueError(f"Failed to analyze story: {str(e)}")
