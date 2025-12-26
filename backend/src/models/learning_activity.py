"""
LearningActivity Model
Educational content or mini-game associated with a blank type.
"""
from datetime import datetime
from typing import TYPE_CHECKING
from uuid import UUID, uuid4

from sqlalchemy import ForeignKey, String
from sqlalchemy.dialects.postgresql import UUID as PG_UUID, JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .base import Base, TimestampMixin
from .enums import ActivityType, BlankType

if TYPE_CHECKING:
    from .learning_session import LearningSession
    from .blank import Blank


class LearningActivity(Base, TimestampMixin):
    """
    Educational content or mini-game associated with a blank type.

    Each activity teaches a Libber about a part of speech or word relationship
    through definitions, examples, mini-games, or relational challenges.

    Attributes:
        id: Primary key
        session_id: ID of the LearningSession this activity belongs to
        blank_id: ID of the Blank this activity teaches
        activity_type: Type of activity (definition, examples, mini_game, etc.)
        blank_type: Type of blank (noun, verb, rhyme, etc.)
        activity_data: JSONB containing activity-specific data
        started_at: When activity was started
        completed_at: When activity was completed
        completion_status: Status (pending, in_progress, completed, skipped)
        performance_data: JSONB containing scores, attempts, time taken
    """

    __tablename__ = "learning_activities"

    # Primary Key
    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        default=uuid4,
    )

    # Foreign Keys
    session_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("learning_sessions.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    blank_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("blanks.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    # Activity Metadata
    activity_type: Mapped[ActivityType] = mapped_column(
        String(30),
        nullable=False,
        index=True,
    )

    blank_type: Mapped[BlankType] = mapped_column(
        String(20),
        nullable=False,
    )

    activity_data: Mapped[dict] = mapped_column(
        JSONB,
        nullable=False,
        default=dict,
    )

    # Timestamps
    started_at: Mapped[datetime] = mapped_column(
        nullable=False,
        default=datetime.utcnow,
    )

    completed_at: Mapped[datetime | None] = mapped_column(index=True)

    # Completion and Performance
    completion_status: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        default="pending",
    )

    performance_data: Mapped[dict] = mapped_column(
        JSONB,
        nullable=False,
        default=dict,
    )

    # Relationships
    session: Mapped["LearningSession"] = relationship(
        "LearningSession",
        back_populates="activities",
    )

    blank: Mapped["Blank"] = relationship(
        "Blank",
        back_populates="learning_activities",
    )

    # Indexes are defined via index=True on columns above
    # Composite indexes defined in migration

    def __repr__(self) -> str:
        return (
            f"<LearningActivity(id={self.id}, "
            f"session_id={self.session_id}, "
            f"activity_type={self.activity_type}, "
            f"blank_type={self.blank_type})>"
        )

    def start_activity(self) -> None:
        """Mark activity as started."""
        self.completion_status = "in_progress"
        self.started_at = datetime.utcnow()

    def complete_activity(
        self,
        attempts: int = 0,
        correct_answers: int = 0,
        total_questions: int = 0,
        time_seconds: int = 0,
        skipped: bool = False,
    ) -> None:
        """
        Mark activity as completed with performance data.

        Args:
            attempts: Number of attempts made
            correct_answers: Number of correct answers
            total_questions: Total number of questions
            time_seconds: Time taken in seconds
            skipped: Whether activity was skipped
        """
        self.completion_status = "skipped" if skipped else "completed"
        self.completed_at = datetime.utcnow()
        self.performance_data = {
            "attempts": attempts,
            "correct_answers": correct_answers,
            "total_questions": total_questions,
            "time_seconds": time_seconds,
            "skipped": skipped,
        }

    def skip_activity(self) -> None:
        """Mark activity as skipped."""
        self.complete_activity(skipped=True)

    def is_complete(self) -> bool:
        """Check if activity is completed."""
        return self.completion_status in ("completed", "skipped")

    def is_relational(self) -> bool:
        """Check if this activity teaches a relational blank type."""
        relational_types = {
            BlankType.RHYME,
            BlankType.HOMOPHONE,
            BlankType.SYNONYM,
            BlankType.ANTONYM,
        }
        return self.blank_type in relational_types

    def validate_relational_data(self) -> tuple[bool, str]:
        """
        Validate that relational activities have required data.

        Returns:
            Tuple of (is_valid, error_message)
        """
        if self.is_relational():
            if "reference_word" not in self.activity_data:
                return (
                    False,
                    f"Relational activity {self.blank_type} requires reference_word in activity_data",
                )
        return (True, "")
