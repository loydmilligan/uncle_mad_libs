"""StoryBook model for assembled final story books."""
from datetime import datetime
from typing import List, Optional
from uuid import UUID

from sqlalchemy import Column, String, Text, ForeignKey, Boolean, Integer, Float
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.dialects.postgresql import JSONB

from .base import Base, UUIDMixin, TimestampMixin
from .enums import StoryBookStatus, NarrationType


class StoryBook(Base, UUIDMixin, TimestampMixin):
    """
    Final assembled story book with video clips, images, and narration.

    A story book is created by Uncle Mat after all blanks have been filled
    and final words selected. It combines:
    - Finalized word videos
    - AI-generated transition images
    - Audio narration (recorded or TTS)
    - Synchronized timeline

    Relationships:
        - madlib: The mad lib this story book is based on
        - uncle_mat: The Uncle Mat who created this
        - assets: All assets (videos, images, audio) in this story book
    """

    __tablename__ = "storybooks"

    # Foreign keys
    madlib_id: Mapped[UUID] = mapped_column(ForeignKey("madlibs.id"), nullable=False)
    uncle_mat_id: Mapped[UUID] = mapped_column(ForeignKey("users.id"), nullable=False)

    # Basic info
    title: Mapped[str] = mapped_column(String(200))
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Status
    status: Mapped[StoryBookStatus] = mapped_column(
        default=StoryBookStatus.DRAFT
    )

    # Narration details
    narration_type: Mapped[NarrationType] = mapped_column(
        default=NarrationType.NONE
    )
    narration_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    narration_duration: Mapped[Optional[float]] = mapped_column(Float, nullable=True)  # seconds

    # Timeline data (ordered list of asset IDs with timing info)
    timeline: Mapped[dict] = mapped_column(
        JSONB,
        default=dict,
        comment="Timeline structure with asset ordering and timing"
    )
    # Timeline structure example:
    # {
    #   "segments": [
    #     {"asset_id": "uuid", "start_time": 0.0, "duration": 5.0, "type": "video"},
    #     {"asset_id": "uuid", "start_time": 5.0, "duration": 3.0, "type": "image"},
    #     ...
    #   ],
    #   "total_duration": 45.5
    # }

    # Final output
    published_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    published_at: Mapped[Optional[datetime]] = mapped_column(nullable=True)

    # Analytics
    total_duration: Mapped[Optional[float]] = mapped_column(Float, nullable=True)  # seconds
    view_count: Mapped[int] = mapped_column(Integer, default=0)

    # Extra metadata
    extra_metadata: Mapped[dict] = mapped_column(
        JSONB,
        default=dict,
        comment="Additional metadata (thumbnail URL, aspect ratio, etc.)"
    )

    # Relationships
    madlib: Mapped["MadLib"] = relationship(
        "MadLib",
        back_populates="storybook",
        foreign_keys=[madlib_id]
    )

    uncle_mat: Mapped["User"] = relationship(
        "User",
        back_populates="storybooks_created",
        foreign_keys=[uncle_mat_id]
    )

    assets: Mapped[List["StoryBookAsset"]] = relationship(
        "StoryBookAsset",
        back_populates="storybook",
        cascade="all, delete-orphan",
        order_by="StoryBookAsset.position"
    )

    def __repr__(self) -> str:
        return f"<StoryBook(id={self.id}, title='{self.title}', status={self.status})>"

    def is_complete(self) -> bool:
        """Check if story book has all required assets."""
        if not self.timeline:
            return False

        segments = self.timeline.get("segments", [])
        if not segments:
            return False

        # Check if narration is required and present
        if self.narration_type != NarrationType.NONE and not self.narration_url:
            return False

        return True

    def can_publish(self) -> bool:
        """Check if story book can be published."""
        return (
            self.status == StoryBookStatus.DRAFT
            and self.is_complete()
            and self.total_duration is not None
            and self.total_duration > 0
        )

    def publish(self, published_url: str) -> None:
        """Mark story book as published."""
        self.status = StoryBookStatus.PUBLISHED
        self.published_url = published_url
        self.published_at = datetime.utcnow()
