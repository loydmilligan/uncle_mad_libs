"""Video model for AI-generated cartoon videos."""
from datetime import datetime
from typing import Optional
from uuid import UUID

from sqlalchemy import DateTime, Enum, ForeignKey, Integer, String, Text
from sqlalchemy.dialects.postgresql import JSONB, UUID as PGUUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .base import Base, TimestampMixin, UUIDMixin
from .enums import VideoGenerationStatus


class Video(Base, UUIDMixin, TimestampMixin):
    """Video entity - AI-generated cartoon videos for Libber submissions."""

    __tablename__ = "videos"

    # Foreign keys
    word_submission_id: Mapped[UUID] = mapped_column(
        PGUUID(as_uuid=True), ForeignKey("word_submissions.id"), nullable=False, index=True
    )
    libber_id: Mapped[UUID] = mapped_column(
        PGUUID(as_uuid=True), ForeignKey("users.id"), nullable=False, index=True
    )
    session_id: Mapped[UUID] = mapped_column(
        PGUUID(as_uuid=True), ForeignKey("learning_sessions.id"), nullable=False, index=True
    )

    # Video generation details
    prompt_text: Mapped[str] = mapped_column(Text, nullable=False)

    # Generation metadata stored as JSONB
    # Structure:
    # {
    #   "word": str,  # The submitted word
    #   "blank_type": str,  # Type of blank (noun, verb, etc.)
    #   "context": str,  # Story context for the word
    #   "style": str,  # Cartoon style (e.g., "pixar-style", "anime")
    #   "characters": [str],  # Characters to feature
    #   "scene_description": str  # Specific scene details
    # }
    generation_metadata: Mapped[dict] = mapped_column(JSONB, nullable=False, default=dict)

    # External service tracking
    runway_task_id: Mapped[Optional[str]] = mapped_column(
        String(200), nullable=True, index=True
    )

    # Generation status and timestamps
    status: Mapped[VideoGenerationStatus] = mapped_column(
        Enum(VideoGenerationStatus),
        nullable=False,
        default=VideoGenerationStatus.PENDING,
        index=True,
    )
    processing_started_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    completed_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    failed_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    # Storage locations
    s3_key: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    cdn_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)

    # Video properties
    duration_seconds: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    file_size_bytes: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)

    # Error tracking
    error_message: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    retry_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)

    # Relationships
    word_submission: Mapped["WordSubmission"] = relationship(
        "WordSubmission", back_populates="videos", foreign_keys=[word_submission_id]
    )
    libber: Mapped["User"] = relationship("User", back_populates="videos")
    session: Mapped["LearningSession"] = relationship(
        "LearningSession", back_populates="videos"
    )

    def __repr__(self) -> str:
        return f"<Video(id={self.id}, submission={self.word_submission_id}, status={self.status})>"

    def start_processing(self, runway_task_id: str) -> None:
        """Mark video generation as started."""
        if self.status == VideoGenerationStatus.PENDING:
            self.status = VideoGenerationStatus.PROCESSING
            self.runway_task_id = runway_task_id
            self.processing_started_at = datetime.utcnow()

    def mark_completed(
        self,
        s3_key: str,
        cdn_url: str,
        duration_seconds: Optional[int] = None,
        file_size_bytes: Optional[int] = None,
    ) -> None:
        """Mark video generation as completed."""
        if self.status == VideoGenerationStatus.PROCESSING:
            self.status = VideoGenerationStatus.COMPLETED
            self.s3_key = s3_key
            self.cdn_url = cdn_url
            self.duration_seconds = duration_seconds
            self.file_size_bytes = file_size_bytes
            self.completed_at = datetime.utcnow()

    def mark_failed(self, error_message: str) -> None:
        """Mark video generation as failed."""
        self.status = VideoGenerationStatus.FAILED
        self.error_message = error_message
        self.failed_at = datetime.utcnow()
        self.retry_count += 1

    def can_retry(self, max_retries: int = 3) -> bool:
        """Check if video generation can be retried."""
        return (
            self.status == VideoGenerationStatus.FAILED
            and self.retry_count < max_retries
        )

    def is_processing(self) -> bool:
        """Check if video is currently being generated."""
        return self.status == VideoGenerationStatus.PROCESSING

    def is_ready(self) -> bool:
        """Check if video is ready for viewing."""
        return self.status == VideoGenerationStatus.COMPLETED and self.cdn_url is not None

    def get_processing_duration(self) -> Optional[int]:
        """Get processing duration in seconds."""
        if not self.processing_started_at:
            return None

        end_time = self.completed_at or self.failed_at or datetime.utcnow()
        duration = (end_time - self.processing_started_at).total_seconds()
        return int(duration)
