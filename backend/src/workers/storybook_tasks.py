"""Storybook assembly background tasks."""
import logging
from typing import Optional
from uuid import UUID

from celery import Task
from sqlalchemy.orm import Session

from .celery_app import celery_app
from ..database import SessionLocal
from ..models import StoryBook
from ..models.enums import StoryBookStatus
from ..services.storybook_service import StoryBookService
from ..services.image_service import ImageService
from ..services.narration_service import NarrationService

logger = logging.getLogger(__name__)


class StoryBookTask(Task):
    """Base task class for storybook operations with database session management."""

    _session: Optional[Session] = None
    _storybook_service: Optional[StoryBookService] = None
    _image_service: Optional[ImageService] = None
    _narration_service: Optional[NarrationService] = None

    @property
    def session(self) -> Session:
        """Get database session for this task."""
        if self._session is None:
            self._session = SessionLocal()
        return self._session

    @property
    def storybook_service(self) -> StoryBookService:
        """Get storybook service for this task."""
        if self._storybook_service is None:
            self._storybook_service = StoryBookService()
        return self._storybook_service

    @property
    def image_service(self) -> ImageService:
        """Get image service for this task."""
        if self._image_service is None:
            self._image_service = ImageService()
        return self._image_service

    @property
    def narration_service(self) -> NarrationService:
        """Get narration service for this task."""
        if self._narration_service is None:
            self._narration_service = NarrationService()
        return self._narration_service

    def after_return(self, *args, **kwargs):
        """Clean up resources after task completion."""
        if self._session is not None:
            self._session.close()
            self._session = None


@celery_app.task(
    bind=True,
    base=StoryBookTask,
    name="uncle_mad_libs.workers.storybook_tasks.assemble_storybook",
    max_retries=3,
    time_limit=1800,  # 30 minute time limit
)
def assemble_storybook(
    self,
    storybook_id: str,
    generate_transitions: bool = False,
    generate_narration: bool = False,
):
    """
    Assemble a complete story book.

    This task orchestrates the complete assembly workflow:
    1. Add all finalized video assets
    2. Optionally generate transition images
    3. Optionally generate TTS narration
    4. Generate timeline
    5. Mark as assembled

    Args:
        storybook_id: UUID of the StoryBook record (as string)
        generate_transitions: Whether to generate transition images
        generate_narration: Whether to generate TTS narration

    Returns:
        dict with assembly result

    Raises:
        Exception: If assembly fails after max retries
    """
    storybook_uuid = UUID(storybook_id)

    try:
        logger.info(f"Starting storybook assembly for {storybook_id}")

        # Get storybook and update status
        storybook = self.session.query(StoryBook).filter(StoryBook.id == storybook_uuid).first()
        if not storybook:
            raise ValueError(f"StoryBook {storybook_id} not found")

        storybook.status = StoryBookStatus.ASSEMBLING
        self.session.commit()

        # Step 1: Add video assets
        logger.info(f"Adding video assets to storybook {storybook_id}")
        video_assets = self.storybook_service.add_video_assets(
            db=self.session,
            storybook_id=storybook_uuid,
        )

        # Step 2: Generate transition images (optional)
        if generate_transitions:
            logger.info(f"Generating transition images for storybook {storybook_id}")
            # This would generate images between video segments
            # Implementation would depend on story structure
            pass

        # Step 3: Generate TTS narration (optional)
        if generate_narration and storybook.madlib and storybook.madlib.story:
            logger.info(f"Generating TTS narration for storybook {storybook_id}")
            import asyncio
            story_text = storybook.madlib.story.content  # Get full story text

            asyncio.run(
                self.narration_service.generate_tts_narration(
                    db=self.session,
                    storybook_id=storybook_uuid,
                    story_text=story_text,
                    narration_style="storyteller",
                )
            )

        # Step 4: Generate timeline
        logger.info(f"Generating timeline for storybook {storybook_id}")
        timeline = self.storybook_service.generate_timeline(
            db=self.session,
            storybook_id=storybook_uuid,
        )

        # Step 5: Mark as assembled
        storybook.status = StoryBookStatus.ASSEMBLED
        self.session.commit()

        logger.info(f"StoryBook {storybook_id} assembled successfully")

        return {
            "status": "assembled",
            "storybook_id": storybook_id,
            "video_count": len(video_assets),
            "total_duration": timeline.get("total_duration"),
        }

    except Exception as exc:
        logger.error(
            f"Error assembling storybook {storybook_id}: {exc}", exc_info=True
        )

        # Mark storybook as failed
        try:
            storybook = self.session.query(StoryBook).filter(StoryBook.id == storybook_uuid).first()
            if storybook:
                storybook.status = StoryBookStatus.DRAFT
                storybook.extra_metadata["assembly_error"] = str(exc)
                self.session.commit()
        except Exception as db_exc:
            logger.error(f"Failed to mark storybook as failed: {db_exc}")

        # Retry task
        raise self.retry(exc=exc, countdown=300)  # Retry after 5 minutes
