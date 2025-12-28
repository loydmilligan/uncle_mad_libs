"""Timeline synchronization service for story books."""
import logging
from typing import List
from uuid import UUID

from sqlalchemy.orm import Session

from ..models import StoryBook, StoryBookAsset
from ..models.enums import AssetType

logger = logging.getLogger(__name__)


class TimelineService:
    """Service for generating and managing story book timelines."""

    def generate_timeline(
        self,
        db: Session,
        storybook_id: UUID,
    ) -> dict:
        """
        Generate timeline structure from story book assets.

        Args:
            db: Database session
            storybook_id: Story book ID

        Returns:
            Timeline dict with segments and total duration
        """
        storybook = db.query(StoryBook).filter(StoryBook.id == storybook_id).first()
        if not storybook:
            raise ValueError(f"Story book {storybook_id} not found")

        # Get all assets ordered by position
        assets = (
            db.query(StoryBookAsset)
            .filter(StoryBookAsset.storybook_id == storybook_id)
            .order_by(StoryBookAsset.position)
            .all()
        )

        segments = []
        current_time = 0.0

        for asset in assets:
            # Determine duration
            duration = asset.duration or self._estimate_duration(asset)

            segment = {
                "asset_id": str(asset.id),
                "asset_type": asset.asset_type.value,
                "start_time": current_time,
                "duration": duration,
                "end_time": current_time + duration,
                "title": asset.title,
            }

            segments.append(segment)
            current_time += duration

        timeline = {
            "segments": segments,
            "total_duration": current_time,
            "asset_count": len(segments),
        }

        # Update storybook with timeline
        storybook.timeline = timeline
        storybook.total_duration = current_time
        db.commit()

        logger.info(f"Generated timeline for storybook {storybook_id}: {current_time}s total")

        return timeline

    def _estimate_duration(self, asset: StoryBookAsset) -> float:
        """Estimate asset duration if not provided."""
        if asset.asset_type == AssetType.VIDEO:
            return 5.0  # Default video duration
        elif asset.asset_type == AssetType.IMAGE:
            return 3.0  # Default image display duration
        elif asset.asset_type == AssetType.AUDIO:
            return 10.0  # Default audio duration
        return 3.0

    def update_timeline(
        self,
        db: Session,
        storybook_id: UUID,
        timeline_updates: dict,
    ) -> dict:
        """
        Update timeline with custom timing/ordering.

        Args:
            db: Database session
            storybook_id: Story book ID
            timeline_updates: Updated timeline data

        Returns:
            Updated timeline dict
        """
        storybook = db.query(StoryBook).filter(StoryBook.id == storybook_id).first()
        if not storybook:
            raise ValueError(f"Story book {storybook_id} not found")

        # Validate and update timeline
        if "segments" in timeline_updates:
            # Recalculate total duration
            total_duration = sum(seg.get("duration", 0) for seg in timeline_updates["segments"])
            timeline_updates["total_duration"] = total_duration

        storybook.timeline = timeline_updates
        storybook.total_duration = timeline_updates.get("total_duration")
        db.commit()

        logger.info(f"Updated timeline for storybook {storybook_id}")

        return storybook.timeline
