"""Story model for Uncle Mad Libs."""
from datetime import datetime
from typing import TYPE_CHECKING, Optional
from uuid import UUID

from sqlalchemy import DateTime, Enum, ForeignKey, String, Text
from sqlalchemy.dialects.postgresql import JSONB, UUID as PGUUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .base import Base, TimestampMixin, UUIDMixin
from .enums import StoryStatus, StoryType

if TYPE_CHECKING:
    from .group import Group
    from .madlib import MadLib
    from .user import User


class Story(Base, UUIDMixin, TimestampMixin):
    """Story entity - narratives created by Uncle Mats."""

    __tablename__ = "stories"

    # Foreign keys
    group_id: Mapped[Optional[UUID]] = mapped_column(
        PGUUID(as_uuid=True), ForeignKey("groups.id"), nullable=True, index=True
    )
    created_by: Mapped[UUID] = mapped_column(
        PGUUID(as_uuid=True), ForeignKey("users.id"), nullable=False, index=True
    )

    # Story content
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    story_type: Mapped[StoryType] = mapped_column(
        Enum(StoryType, values_callable=lambda x: [e.value for e in x]), nullable=False, index=True
    )
    story_text: Mapped[str] = mapped_column(Text, nullable=False)

    # Story elements stored as JSONB
    # Structure:
    # {
    #   "characters": [{"name": str, "role": str, "description": str}],
    #   "setting": {"time": str, "place": str, "atmosphere": str},
    #   "plot": {"beginning": str, "middle": str, "end": str},
    #   "moral": str,
    #   "style": str,
    #   "themes": [str]
    # }
    story_elements: Mapped[dict] = mapped_column(JSONB, nullable=False, default=dict)

    # Status and timestamps
    status: Mapped[StoryStatus] = mapped_column(
        Enum(StoryStatus, values_callable=lambda x: [e.value for e in x]),
        nullable=False,
        default=StoryStatus.DRAFT,
        index=True,
    )
    finalized_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    # Activation timestamp - when Libbers first engaged with this story
    activated_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    # Relationships
    group: Mapped[Optional["Group"]] = relationship(
        "Group",
        back_populates="stories",
        foreign_keys=[group_id],
    )
    creator: Mapped["User"] = relationship("User", back_populates="stories")
    madlib: Mapped[Optional["MadLib"]] = relationship(
        "MadLib", back_populates="story", uselist=False
    )

    def __repr__(self) -> str:
        return f"<Story(id={self.id}, title='{self.title}', type={self.story_type}, status={self.status})>"

    @property
    def is_active(self) -> bool:
        """Check if this story is the active story for its group."""
        if not self.group_id or not self.group:
            return False
        return self.group.active_story_id == self.id

    def activate(self) -> None:
        """Mark this story as activated (first Libber engagement)."""
        if self.activated_at is None:
            self.activated_at = datetime.utcnow()

    def can_libber_interact(self) -> bool:
        """Check if Libbers can fill blanks for this story."""
        # Must be active and in a state where blanks can be filled
        return self.is_active and self.status in (
            StoryStatus.MADLIBIZED,
            StoryStatus.COMPLETED,  # Allow interaction even after completion for current active
        )

    def can_libber_view(self) -> bool:
        """Check if Libbers can view this story (read-only for non-active)."""
        # Can view if madlibized or completed, regardless of active state
        return self.status in (StoryStatus.MADLIBIZED, StoryStatus.COMPLETED)

    def finalize(self) -> None:
        """Mark story as finalized."""
        if self.status == StoryStatus.DRAFT:
            self.status = StoryStatus.FINALIZED
            self.finalized_at = datetime.utcnow()

    def is_finalized(self) -> bool:
        """Check if story is finalized."""
        return self.status in (StoryStatus.FINALIZED, StoryStatus.MADLIBIZED, StoryStatus.COMPLETED)

    def can_edit(self) -> bool:
        """Check if story can be edited."""
        return self.status == StoryStatus.DRAFT

    def validate_elements(self) -> bool:
        """Validate that story has all required elements."""
        if not self.story_elements:
            return False

        required_keys = ["characters", "setting", "plot", "moral"]
        if not all(key in self.story_elements for key in required_keys):
            return False

        # Validate characters
        characters = self.story_elements.get("characters", [])
        if not characters or not isinstance(characters, list):
            return False

        # Validate setting
        setting = self.story_elements.get("setting", {})
        if not setting or not isinstance(setting, dict):
            return False

        # Validate plot
        plot = self.story_elements.get("plot", {})
        if not plot or not isinstance(plot, dict):
            return False
        if not all(key in plot for key in ["beginning", "middle", "end"]):
            return False

        # Validate moral
        moral = self.story_elements.get("moral")
        if not moral or not isinstance(moral, str):
            return False

        return True
