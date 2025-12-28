"""Feedback message model for Uncle Mat's feedback to Libbers."""
from datetime import datetime
from typing import TYPE_CHECKING
from uuid import UUID

from sqlalchemy import String, Text, ForeignKey, DateTime, Enum as SQLEnum, Boolean
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .base import Base, UUIDMixin, TimestampMixin
from .enums import EncouragementType

if TYPE_CHECKING:
    from .user import User
    from .word_submission import WordSubmission


class FeedbackMessage(Base, UUIDMixin, TimestampMixin):
    """
    Feedback message from Uncle Mat to Libber about their word submission.

    Uncle Mats can send personalized feedback to encourage and guide Libbers
    in their language learning journey.
    """

    __tablename__ = "feedback_messages"

    # Relationships
    uncle_mat_id: Mapped[UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    libber_id: Mapped[UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    submission_id: Mapped[UUID] = mapped_column(
        ForeignKey("word_submissions.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    # Feedback content
    encouragement_type: Mapped[EncouragementType] = mapped_column(
        SQLEnum(EncouragementType, native_enum=False, length=20),
        nullable=False,
        index=True,
    )
    message: Mapped[str] = mapped_column(
        Text,
        nullable=False,
    )

    # Metadata
    is_read: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=False,
        index=True,
    )
    read_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    # SQLAlchemy relationships
    uncle_mat: Mapped["User"] = relationship(
        "User",
        foreign_keys=[uncle_mat_id],
        back_populates="feedback_sent",
    )
    libber: Mapped["User"] = relationship(
        "User",
        foreign_keys=[libber_id],
        back_populates="feedback_received",
    )
    submission: Mapped["WordSubmission"] = relationship(
        "WordSubmission",
        back_populates="feedback_messages",
    )

    def __repr__(self) -> str:
        """String representation."""
        return (
            f"<FeedbackMessage(id={self.id}, "
            f"type={self.encouragement_type.value}, "
            f"from={self.uncle_mat_id}, "
            f"to={self.libber_id})>"
        )

    def mark_as_read(self) -> None:
        """Mark the feedback message as read."""
        if not self.is_read:
            self.is_read = True
            self.read_at = datetime.utcnow()
