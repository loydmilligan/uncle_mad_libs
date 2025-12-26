"""GroupMember model - join table for User-Group many-to-many relationship."""
from uuid import UUID

from sqlalchemy import Enum, ForeignKey, UniqueConstraint
from sqlalchemy.dialects.postgresql import UUID as PGUUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .base import Base, TimestampMixin, UUIDMixin
from .enums import GroupMemberStatus, UserRole


class GroupMember(Base, UUIDMixin, TimestampMixin):
    """Group membership model."""

    __tablename__ = "group_members"
    __table_args__ = (UniqueConstraint("user_id", "group_id", name="uq_user_group"),)

    # Foreign keys
    user_id: Mapped[UUID] = mapped_column(
        PGUUID(as_uuid=True), ForeignKey("users.id"), nullable=False, index=True
    )
    group_id: Mapped[UUID] = mapped_column(
        PGUUID(as_uuid=True), ForeignKey("groups.id"), nullable=False, index=True
    )

    # Role in this specific group (may differ from user's default role)
    role_in_group: Mapped[UserRole] = mapped_column(Enum(UserRole), nullable=False)

    # Status
    status: Mapped[GroupMemberStatus] = mapped_column(
        Enum(GroupMemberStatus), nullable=False, default=GroupMemberStatus.ACTIVE
    )

    # Relationships
    user: Mapped["User"] = relationship("User", back_populates="group_memberships")
    group: Mapped["Group"] = relationship("Group", back_populates="members")

    def __repr__(self) -> str:
        return f"<GroupMember(user_id={self.user_id}, group_id={self.group_id}, role={self.role_in_group})>"
