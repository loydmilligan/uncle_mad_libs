"""
LearningSession Model
Represents a set of three blanks presented to a Libber for educational interaction.
"""
from datetime import datetime
from typing import TYPE_CHECKING, List
from uuid import UUID, uuid4

from sqlalchemy import Boolean, ForeignKey, Integer, String, ARRAY
from sqlalchemy.dialects.postgresql import UUID as PG_UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .base import Base, TimestampMixin
from .enums import SessionStatus

if TYPE_CHECKING:
    from .madlib import MadLib
    from .user import User
    from .learning_activity import LearningActivity
    from .word_submission import WordSubmission


class LearningSession(Base, TimestampMixin):
    """
    A set of three blanks presented to a Libber.

    Libbers complete sessions in groups of exactly 3 blanks, engaging with
    educational activities for each blank type before submitting their words.

    Attributes:
        id: Primary key
        mad_lib_id: ID of the MadLib this session belongs to
        libber_id: ID of the Libber completing this session
        session_number: Sequential number for this Libber (1st, 2nd, 3rd session, etc.)
        blank_ids: Array of exactly 3 blank UUIDs
        status: Current status (pending, in_progress, completed, abandoned)
        started_at: When the Libber started the session
        completed_at: When the Libber completed all 3 blanks
        feedback_shown: Whether positive feedback was delivered
        performance_score: Score 0-100 based on learning activities
    """

    __tablename__ = "learning_sessions"

    # Primary Key
    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        default=uuid4,
    )

    # Foreign Keys
    mad_lib_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("madlibs.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    libber_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    # Session Metadata
    session_number: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
    )

    blank_ids: Mapped[List[UUID]] = mapped_column(
        ARRAY(PG_UUID(as_uuid=True)),
        nullable=False,
    )

    status: Mapped[SessionStatus] = mapped_column(
        String(20),
        nullable=False,
        default=SessionStatus.PENDING,
        index=True,
    )

    # Timestamps
    started_at: Mapped[datetime | None] = mapped_column(index=True)
    completed_at: Mapped[datetime | None] = mapped_column()

    # Feedback and Performance
    feedback_shown: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=False,
    )

    performance_score: Mapped[int | None] = mapped_column(
        Integer,
    )

    # Relationships
    mad_lib: Mapped["MadLib"] = relationship(
        "MadLib",
        back_populates="learning_sessions",
    )

    libber: Mapped["User"] = relationship(
        "User",
        back_populates="learning_sessions",
        foreign_keys=[libber_id],
    )

    activities: Mapped[List["LearningActivity"]] = relationship(
        "LearningActivity",
        back_populates="session",
        cascade="all, delete-orphan",
    )

    word_submissions: Mapped[List["WordSubmission"]] = relationship(
        "WordSubmission",
        back_populates="session",
        cascade="all, delete-orphan",
    )

    videos: Mapped[List["Video"]] = relationship(
        "Video",
        back_populates="session",
        cascade="all, delete-orphan",
    )

    # Indexes are defined via index=True on columns above
    # Composite indexes defined in migration

    def __repr__(self) -> str:
        return (
            f"<LearningSession(id={self.id}, "
            f"libber_id={self.libber_id}, "
            f"session_number={self.session_number}, "
            f"status={self.status})>"
        )

    def validate_blank_count(self) -> tuple[bool, str]:
        """
        Validate that session has exactly 3 blanks.

        Returns:
            Tuple of (is_valid, error_message)
        """
        if len(self.blank_ids) != 3:
            return (
                False,
                f"Session must have exactly 3 blanks, got {len(self.blank_ids)}",
            )
        return (True, "")

    def start_session(self) -> None:
        """
        Mark session as started.

        Raises:
            ValueError: If session is not in PENDING status
        """
        if self.status != SessionStatus.PENDING:
            raise ValueError(f"Cannot start session with status {self.status}")

        self.status = SessionStatus.IN_PROGRESS
        self.started_at = datetime.utcnow()

    def complete_session(self, performance_score: int) -> None:
        """
        Mark session as completed.

        Args:
            performance_score: Score 0-100 based on learning activities

        Raises:
            ValueError: If session is not in IN_PROGRESS status or score is invalid
        """
        if self.status != SessionStatus.IN_PROGRESS:
            raise ValueError(f"Cannot complete session with status {self.status}")

        if not 0 <= performance_score <= 100:
            raise ValueError(f"Performance score must be 0-100, got {performance_score}")

        self.status = SessionStatus.COMPLETED
        self.completed_at = datetime.utcnow()
        self.performance_score = performance_score

    def abandon_session(self) -> None:
        """
        Mark session as abandoned.

        Raises:
            ValueError: If session is not in IN_PROGRESS status
        """
        if self.status != SessionStatus.IN_PROGRESS:
            raise ValueError(f"Cannot abandon session with status {self.status}")

        self.status = SessionStatus.ABANDONED

    def is_complete(self) -> bool:
        """Check if session is completed."""
        return self.status == SessionStatus.COMPLETED

    def is_in_progress(self) -> bool:
        """Check if session is in progress."""
        return self.status == SessionStatus.IN_PROGRESS
