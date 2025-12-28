"""Story book assembly and management service."""
import logging
from datetime import datetime
from typing import List, Optional
from uuid import UUID

from sqlalchemy.orm import Session

from ..models import StoryBook, StoryBookAsset, MadLib, WordSubmission, Video
from ..models.enums import StoryBookStatus, AssetType, BlankStatus
from .timeline_service import TimelineService

logger = logging.getLogger(__name__)


class StoryBookService:
    """Service for assembling and managing story books."""

    def __init__(self):
        self.timeline_service = TimelineService()

    def create_storybook(
        self,
        db: Session,
        madlib_id: UUID,
        uncle_mat_id: UUID,
        title: str,
        description: Optional[str] = None,
    ) -> StoryBook:
        """
        Create a new story book from a finalized mad lib.

        Args:
            db: Database session
            madlib_id: Mad lib ID
            uncle_mat_id: Uncle Mat ID
            title: Story book title
            description: Optional description

        Returns:
            Created StoryBook

        Raises:
            ValueError: If mad lib not complete or already has story book
        """
        # Verify mad lib exists and is complete
        madlib = db.query(MadLib).filter(MadLib.id == madlib_id).first()
        if not madlib:
            raise ValueError(f"Mad lib {madlib_id} not found")

        # Check if all blanks have final selections
        from ..services.selection_service import SelectionService
        if not SelectionService.is_madlib_complete(db, madlib_id):
            raise ValueError("Mad lib must have all blanks finalized")

        # Check if story book already exists
        if madlib.storybook:
            raise ValueError("Story book already exists for this mad lib")

        # Create story book
        storybook = StoryBook(
            madlib_id=madlib_id,
            uncle_mat_id=uncle_mat_id,
            title=title,
            description=description,
            status=StoryBookStatus.DRAFT,
            timeline={},
            view_count=0,
            metadata={},
        )

        db.add(storybook)
        db.commit()
        db.refresh(storybook)

        logger.info(f"Created storybook {storybook.id} for madlib {madlib_id}")

        return storybook

    def add_video_assets(
        self,
        db: Session,
        storybook_id: UUID,
    ) -> List[StoryBookAsset]:
        """
        Add all finalized word videos as assets to the story book.

        Args:
            db: Database session
            storybook_id: Story book ID

        Returns:
            List of created StoryBookAsset records
        """
        storybook = db.query(StoryBook).filter(StoryBook.id == storybook_id).first()
        if not storybook:
            raise ValueError(f"Story book {storybook_id} not found")

        # Get all final word submissions with their videos
        final_submissions = (
            db.query(WordSubmission)
            .join(WordSubmission.blank)
            .filter(
                WordSubmission.blank.has(madlib_id=storybook.madlib_id),
                WordSubmission.is_final_selection == True,
            )
            .order_by(WordSubmission.blank.position_in_story)
            .all()
        )

        assets = []
        position = 0

        for submission in final_submissions:
            if submission.video and submission.video.cdn_url:
                asset = StoryBookAsset(
                    storybook_id=storybook_id,
                    video_id=submission.video.id,
                    submission_id=submission.id,
                    asset_type=AssetType.VIDEO,
                    asset_url=submission.video.cdn_url,
                    thumbnail_url=submission.video.thumbnail_url,
                    position=position,
                    duration=5.0,  # Default 5 seconds, update with actual duration
                    title=f"{submission.blank.blank_type.value}: {submission.word}",
                    metadata={
                        "word": submission.word,
                        "blank_type": submission.blank.blank_type.value,
                        "libber_id": str(submission.libber_id) if submission.libber_id else None,
                    },
                )
                db.add(asset)
                assets.append(asset)
                position += 1

        db.commit()

        logger.info(f"Added {len(assets)} video assets to storybook {storybook_id}")

        return assets

    def generate_timeline(
        self,
        db: Session,
        storybook_id: UUID,
    ) -> dict:
        """
        Generate timeline from story book assets.

        Args:
            db: Database session
            storybook_id: Story book ID

        Returns:
            Timeline dict
        """
        return self.timeline_service.generate_timeline(db, storybook_id)

    def publish_storybook(
        self,
        db: Session,
        storybook_id: UUID,
        published_url: str,
    ) -> StoryBook:
        """
        Publish a story book.

        Args:
            db: Database session
            storybook_id: Story book ID
            published_url: Final published URL

        Returns:
            Updated StoryBook

        Raises:
            ValueError: If story book cannot be published
        """
        storybook = db.query(StoryBook).filter(StoryBook.id == storybook_id).first()
        if not storybook:
            raise ValueError(f"Story book {storybook_id} not found")

        if not storybook.can_publish():
            raise ValueError("Story book is not ready to publish")

        storybook.publish(published_url)
        db.commit()
        db.refresh(storybook)

        logger.info(f"Published storybook {storybook_id}")

        return storybook
