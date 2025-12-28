"""
WordSubmission Model
A Libber's word for a specific blank.
"""
from datetime import datetime
from typing import TYPE_CHECKING, List
from uuid import UUID, uuid4

from sqlalchemy import Boolean, ForeignKey, String, Float, ARRAY
from sqlalchemy.dialects.postgresql import UUID as PG_UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .base import Base, TimestampMixin
from .enums import InputMethod, ModerationStatus

if TYPE_CHECKING:
    from .blank import Blank
    from .learning_session import LearningSession
    from .user import User
    from .video import Video
    from .feedback_message import FeedbackMessage


class WordSubmission(Base, TimestampMixin):
    """
    A Libber's word for a specific blank.

    Libbers submit words via voice or text input after completing educational
    activities. Words are moderated for appropriateness before being used.

    Attributes:
        id: Primary key
        blank_id: ID of the Blank this word is for
        session_id: ID of the LearningSession this submission belongs to
        libber_id: ID of the Libber who submitted the word
        word: The submitted word
        input_method: How the word was submitted (voice or text)
        transcription_confidence: Confidence score 0-1 for voice input
        moderation_status: Status of moderation (pending, approved, flagged, rejected)
        moderation_flags: List of specific issues if flagged
        video_id: ID of the Video generated for this submission
        is_final_selection: Whether Uncle Mat chose this for the final story
        submitted_at: When the word was submitted
        reviewed_at: When Uncle Mat reviewed the submission
    """

    __tablename__ = "word_submissions"

    # Primary Key
    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        default=uuid4,
    )

    # Foreign Keys
    blank_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("blanks.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    session_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("learning_sessions.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    libber_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    # Word Data
    word: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
    )

    input_method: Mapped[InputMethod] = mapped_column(
        String(10),
        nullable=False,
    )

    transcription_confidence: Mapped[float | None] = mapped_column(
        Float,
    )

    # Moderation
    moderation_status: Mapped[ModerationStatus] = mapped_column(
        String(20),
        nullable=False,
        default=ModerationStatus.PENDING,
        index=True,
    )

    moderation_flags: Mapped[List[str]] = mapped_column(
        ARRAY(String),
        nullable=False,
        default=list,
    )

    # Video and Selection
    video_id: Mapped[UUID | None] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("videos.id", ondelete="SET NULL"),
        unique=True,
    )

    is_final_selection: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=False,
        index=True,
    )

    # Timestamps
    submitted_at: Mapped[datetime] = mapped_column(
        nullable=False,
        default=datetime.utcnow,
        index=True,
    )

    reviewed_at: Mapped[datetime | None] = mapped_column()

    # Relationships
    blank: Mapped["Blank"] = relationship(
        "Blank",
        back_populates="word_submissions",
    )

    session: Mapped["LearningSession"] = relationship(
        "LearningSession",
        back_populates="word_submissions",
    )

    libber: Mapped["User"] = relationship(
        "User",
        back_populates="word_submissions",
        foreign_keys=[libber_id],
    )

    videos: Mapped[List["Video"]] = relationship(
        "Video",
        back_populates="word_submission",
        foreign_keys="Video.word_submission_id",
    )

    feedback_messages: Mapped[List["FeedbackMessage"]] = relationship(
        "FeedbackMessage",
        back_populates="submission",
        cascade="all, delete-orphan",
    )

    # Indexes are defined via index=True on columns above
    # Composite indexes defined in migration

    def __repr__(self) -> str:
        return (
            f"<WordSubmission(id={self.id}, "
            f"blank_id={self.blank_id}, "
            f"word='{self.word}', "
            f"moderation_status={self.moderation_status})>"
        )

    def validate_word(self) -> tuple[bool, str]:
        """
        Validate word meets basic requirements.

        Returns:
            Tuple of (is_valid, error_message)
        """
        if not self.word:
            return (False, "Word cannot be empty")

        if len(self.word) < 1 or len(self.word) > 50:
            return (False, f"Word must be 1-50 characters, got {len(self.word)}")

        # Basic validation - word should be alphabetic (allow hyphens and apostrophes)
        if not all(c.isalpha() or c in ("-", "'", " ") for c in self.word):
            return (False, "Word must contain only letters, hyphens, apostrophes, or spaces")

        return (True, "")

    def approve(self) -> None:
        """
        Approve word submission.

        Raises:
            ValueError: If word is not in PENDING status
        """
        if self.moderation_status != ModerationStatus.PENDING:
            raise ValueError(
                f"Cannot approve submission with status {self.moderation_status}"
            )

        self.moderation_status = ModerationStatus.APPROVED

    def flag(self, flags: List[str]) -> None:
        """
        Flag word submission for review.

        Args:
            flags: List of specific issues (e.g., ["inappropriate", "offensive"])

        Raises:
            ValueError: If word is not in PENDING status or flags are empty
        """
        if self.moderation_status != ModerationStatus.PENDING:
            raise ValueError(
                f"Cannot flag submission with status {self.moderation_status}"
            )

        if not flags:
            raise ValueError("Must provide at least one flag")

        self.moderation_status = ModerationStatus.FLAGGED
        self.moderation_flags = flags

    def reject(self, flags: List[str]) -> None:
        """
        Reject word submission.

        Args:
            flags: List of specific issues

        Raises:
            ValueError: If word is not FLAGGED or flags are empty
        """
        if self.moderation_status not in (
            ModerationStatus.PENDING,
            ModerationStatus.FLAGGED,
        ):
            raise ValueError(
                f"Cannot reject submission with status {self.moderation_status}"
            )

        if not flags:
            raise ValueError("Must provide at least one flag")

        self.moderation_status = ModerationStatus.REJECTED
        self.moderation_flags = flags

    def select_for_final(self) -> None:
        """
        Mark this submission as Uncle Mat's final selection.

        Raises:
            ValueError: If word is not approved
        """
        if self.moderation_status != ModerationStatus.APPROVED:
            raise ValueError(
                f"Cannot select submission with status {self.moderation_status}"
            )

        self.is_final_selection = True
        self.reviewed_at = datetime.utcnow()

    def is_approved(self) -> bool:
        """Check if word is approved."""
        return self.moderation_status == ModerationStatus.APPROVED

    def is_voice_input(self) -> bool:
        """Check if word was submitted via voice."""
        return self.input_method == InputMethod.VOICE
