"""Group model."""
from typing import Optional
from uuid import UUID

from sqlalchemy import ForeignKey, String, Text
from sqlalchemy.dialects.postgresql import JSONB, UUID as PGUUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .base import Base, TimestampMixin, UUIDMixin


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
    stories: Mapped[list["Story"]] = relationship("Story", back_populates="group")
    mad_libs: Mapped[list["MadLib"]] = relationship("MadLib", back_populates="group")
    story_books: Mapped[list["StoryBook"]] = relationship("StoryBook", back_populates="group")

    def __repr__(self) -> str:
        return f"<Group(id={self.id}, name={self.name})>"
