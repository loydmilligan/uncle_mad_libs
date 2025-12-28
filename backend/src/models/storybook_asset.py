"""StoryBookAsset model for individual assets in story books."""
from typing import Optional
from uuid import UUID

from sqlalchemy import Column, String, Text, ForeignKey, Integer, Float
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.dialects.postgresql import JSONB

from .base import Base, UUIDMixin, TimestampMixin
from .enums import AssetType


class StoryBookAsset(Base, UUIDMixin, TimestampMixin):
    """
    Individual asset (video, image, audio) in a story book.

    Assets can be:
    - Videos: Finalized word submission videos
    - Images: AI-generated transition images
    - Audio: Narration audio clips

    Relationships:
        - storybook: The story book this asset belongs to
        - video: If this is a video asset, reference to the Video
        - submission: If this is from a word submission, reference to it
    """

    __tablename__ = "storybook_assets"

    # Foreign keys
    storybook_id: Mapped[UUID] = mapped_column(ForeignKey("storybooks.id"), nullable=False)
    video_id: Mapped[Optional[UUID]] = mapped_column(ForeignKey("videos.id"), nullable=True)
    submission_id: Mapped[Optional[UUID]] = mapped_column(
        ForeignKey("word_submissions.id"),
        nullable=True
    )

    # Asset details
    asset_type: Mapped[AssetType] = mapped_column(nullable=False)
    asset_url: Mapped[str] = mapped_column(String(500))
    thumbnail_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)

    # Positioning and timing
    position: Mapped[int] = mapped_column(
        Integer,
        comment="Position in the story book timeline (0-indexed)"
    )
    duration: Mapped[Optional[float]] = mapped_column(
        Float,
        nullable=True,
        comment="Duration in seconds"
    )

    # Display details
    title: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)
    caption: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Generation metadata
    generation_prompt: Mapped[Optional[str]] = mapped_column(
        Text,
        nullable=True,
        comment="For AI-generated images, the prompt used"
    )
    generation_params: Mapped[dict] = mapped_column(
        JSONB,
        default=dict,
        comment="Generation parameters (model, size, quality, etc.)"
    )

    # Extra metadata
    extra_metadata: Mapped[dict] = mapped_column(
        JSONB,
        default=dict,
        comment="Additional metadata (dimensions, file size, etc.)"
    )

    # Relationships
    storybook: Mapped["StoryBook"] = relationship(
        "StoryBook",
        back_populates="assets",
        foreign_keys=[storybook_id]
    )

    video: Mapped[Optional["Video"]] = relationship(
        "Video",
        foreign_keys=[video_id]
    )

    submission: Mapped[Optional["WordSubmission"]] = relationship(
        "WordSubmission",
        foreign_keys=[submission_id]
    )

    def __repr__(self) -> str:
        return f"<StoryBookAsset(id={self.id}, type={self.asset_type}, position={self.position})>"

    def is_video(self) -> bool:
        """Check if this asset is a video."""
        return self.asset_type == AssetType.VIDEO

    def is_image(self) -> bool:
        """Check if this asset is an image."""
        return self.asset_type == AssetType.IMAGE

    def is_audio(self) -> bool:
        """Check if this asset is audio."""
        return self.asset_type == AssetType.AUDIO
