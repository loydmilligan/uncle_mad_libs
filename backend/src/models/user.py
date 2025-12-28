"""User model."""
from datetime import datetime
from typing import Optional

from sqlalchemy import DateTime, Enum, Integer, String, Text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .base import Base, TimestampMixin, UUIDMixin
from .enums import UserRole


class User(Base, UUIDMixin, TimestampMixin):
    """User model for Uncle Mats and Libbers."""

    __tablename__ = "users"

    # Authentication
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)

    # Profile
    role: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        index=True
    )
    display_name: Mapped[str] = mapped_column(String(100), nullable=False)
    avatar_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    age: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)  # For Libbers

    # Activity tracking
    last_login: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    # Preferences (JSONB)
    preferences: Mapped[Optional[dict]] = mapped_column(JSONB, nullable=True, default=dict)
    # Example structure:
    # {
    #   "notification_settings": {"push": true, "email": false},
    #   "audio_preferences": {"narration_speed": "normal", "voice": "default"}
    # }

    # Relationships
    group_memberships: Mapped[list["GroupMember"]] = relationship(
        "GroupMember", back_populates="user", cascade="all, delete-orphan"
    )
    created_stories: Mapped[list["Story"]] = relationship(
        "Story", back_populates="creator", foreign_keys="Story.created_by"
    )
    learning_sessions: Mapped[list["LearningSession"]] = relationship(
        "LearningSession", back_populates="libber"
    )
    word_submissions: Mapped[list["WordSubmission"]] = relationship(
        "WordSubmission", back_populates="libber"
    )
    videos: Mapped[list["Video"]] = relationship(
        "Video", back_populates="libber"
    )
    feedback_sent: Mapped[list["FeedbackMessage"]] = relationship(
        "FeedbackMessage",
        back_populates="uncle_mat",
        foreign_keys="FeedbackMessage.uncle_mat_id",
    )
    feedback_received: Mapped[list["FeedbackMessage"]] = relationship(
        "FeedbackMessage",
        back_populates="libber",
        foreign_keys="FeedbackMessage.libber_id",
    )
    storybooks_created: Mapped[list["StoryBook"]] = relationship(
        "StoryBook",
        back_populates="uncle_mat",
        foreign_keys="StoryBook.uncle_mat_id",
    )
    # notifications: Mapped[list["Notification"]] = relationship(
    #     "Notification", back_populates="user"
    # )
    stories: Mapped[list["Story"]] = relationship(
        "Story", back_populates="creator"
    )

    def __repr__(self) -> str:
        return f"<User(id={self.id}, email={self.email}, role={self.role})>"
