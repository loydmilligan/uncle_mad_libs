"""Group model."""
from typing import TYPE_CHECKING, Optional
from uuid import UUID

from sqlalchemy import ForeignKey, String, Text
from sqlalchemy.dialects.postgresql import JSONB, UUID as PGUUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .base import Base, TimestampMixin, UUIDMixin

if TYPE_CHECKING:
    from .group_member import GroupMember
    from .madlib import MadLib
    from .story import Story


class Group(Base, UUIDMixin, TimestampMixin):
    """Group model for collaborative story creation."""

    __tablename__ = "groups"

    # Basic info
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Creator
    created_by: Mapped[UUID] = mapped_column(
        PGUUID(as_uuid=True), ForeignKey("users.id"), nullable=False, index=True
    )

    # Active story - only one story can be active per group at a time
    # A story becomes active when Libbers start engaging with it
    active_story_id: Mapped[Optional[UUID]] = mapped_column(
        PGUUID(as_uuid=True),
        ForeignKey("stories.id", use_alter=True, name="fk_groups_active_story"),
        nullable=True,
        index=True,
    )

    # Settings (JSONB)
    settings: Mapped[Optional[dict]] = mapped_column(JSONB, nullable=True, default=dict)
    # Example structure:
    # {
    #   "notification_preferences": {"new_story": true},
    #   "session_scheduling": {"preferred_times": ["6am-9am", "2pm-8pm"]}
    # }

    # Relationships
    members: Mapped[list["GroupMember"]] = relationship(
        "GroupMember", back_populates="group", cascade="all, delete-orphan"
    )
    stories: Mapped[list["Story"]] = relationship(
        "Story",
        back_populates="group",
        foreign_keys="Story.group_id",
    )
    madlibs: Mapped[list["MadLib"]] = relationship("MadLib", back_populates="group")

    # Active story relationship (separate from stories list)
    active_story: Mapped[Optional["Story"]] = relationship(
        "Story",
        foreign_keys=[active_story_id],
        post_update=True,  # Avoids circular dependency issues during insert
    )

    def __repr__(self) -> str:
        return f"<Group(id={self.id}, name={self.name})>"

    def set_active_story(self, story: Optional["Story"]) -> None:
        """Set the active story for this group."""
        self.active_story_id = story.id if story else None
        self.active_story = story

    def has_active_story(self) -> bool:
        """Check if group has an active story."""
        return self.active_story_id is not None
