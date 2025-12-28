"""MadLib model for story blanks and word submissions."""
from datetime import datetime
from typing import TYPE_CHECKING, Optional
from uuid import UUID

from sqlalchemy import Integer, ForeignKey, Enum, DateTime
from sqlalchemy.dialects.postgresql import UUID as PGUUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .base import Base, UUIDMixin, TimestampMixin
from .enums import MadLibStatus

if TYPE_CHECKING:
    from .story import Story
    from .group import Group
    from .user import User
    from .blank import Blank
    from .learning_session import LearningSession


class MadLib(Base, UUIDMixin, TimestampMixin):
    """
    MadLib model representing a story with blanks for Libbers to fill.

    A MadLib is created from a finalized Story by an Uncle Mat through an
    AI-assisted madlibization process. It contains multiple Blanks that
    Libbers fill during learning sessions.

    Lifecycle: draft → submitted → in_progress → completed
    """

    __tablename__ = "madlibs"

    # Foreign keys
    story_id: Mapped[UUID] = mapped_column(
        PGUUID(as_uuid=True),
        ForeignKey("stories.id"),
        unique=True,
        nullable=False,
    )
    group_id: Mapped[UUID] = mapped_column(
        PGUUID(as_uuid=True),
        ForeignKey("groups.id"),
        nullable=False,
    )
    submitted_by: Mapped[UUID] = mapped_column(
        PGUUID(as_uuid=True),
        ForeignKey("users.id"),
        nullable=False,
    )

    # Blank tracking
    total_blanks: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    blanks_completed: Mapped[int] = mapped_column(Integer, nullable=False, default=0)

    # Status and timestamps
    status: Mapped[MadLibStatus] = mapped_column(
        Enum(MadLibStatus, values_callable=lambda x: [e.value for e in x]),
        nullable=False,
        default=MadLibStatus.DRAFT,
    )
    submitted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    # Relationships
    story: Mapped["Story"] = relationship("Story", back_populates="madlib")
    group: Mapped["Group"] = relationship("Group", back_populates="madlibs")
    submitter: Mapped["User"] = relationship("User", foreign_keys=[submitted_by])
    blanks: Mapped[list["Blank"]] = relationship(
        "Blank",
        back_populates="madlib",
        cascade="all, delete-orphan",
        order_by="Blank.position_in_story",
    )
    learning_sessions: Mapped[list["LearningSession"]] = relationship(
        "LearningSession",
        back_populates="mad_lib",
        cascade="all, delete-orphan",
    )
    storybook: Mapped[Optional["StoryBook"]] = relationship(
        "StoryBook",
        back_populates="madlib",
        uselist=False,
    )

    def __repr__(self) -> str:
        return f"<MadLib {self.id} story={self.story_id} status={self.status}>"

    def is_submitted(self) -> bool:
        """Check if madlib has been submitted to Libbers."""
        return self.status != MadLibStatus.DRAFT

    def is_completed(self) -> bool:
        """Check if all blanks have been finalized."""
        return self.status == MadLibStatus.COMPLETED

    def can_edit(self) -> bool:
        """Check if madlib can be edited (only in draft)."""
        return self.status == MadLibStatus.DRAFT

    def update_completion_stats(self) -> None:
        """
        Update blanks_completed count based on finalized blanks.
        Should be called after blank status changes.
        """
        from .enums import BlankStatus

        self.blanks_completed = sum(
            1 for blank in self.blanks if blank.status == BlankStatus.FINALIZED
        )

        # Auto-complete if all blanks finalized
        if self.blanks_completed == self.total_blanks and self.total_blanks > 0:
            self.status = MadLibStatus.COMPLETED
            if not self.completed_at:
                self.completed_at = datetime.utcnow()

    def submit(self) -> None:
        """
        Submit madlib to make it available to Libbers.
        Validates minimum blank requirement.

        Raises:
            ValueError: If madlib has fewer than 3 blanks
        """
        if self.total_blanks < 3:
            raise ValueError("MadLib must have at least 3 blanks to submit")

        self.status = MadLibStatus.SUBMITTED
        self.submitted_at = datetime.utcnow()

    def start_progress(self) -> None:
        """Mark madlib as in progress (first Libber started session)."""
        if self.status == MadLibStatus.SUBMITTED:
            self.status = MadLibStatus.IN_PROGRESS
