"""GroupInvitation model for managing group invitations."""
from datetime import datetime, timedelta
from typing import Optional
from uuid import UUID

from sqlalchemy import ForeignKey, String, Text
from sqlalchemy.dialects.postgresql import UUID as PGUUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .base import Base, TimestampMixin, UUIDMixin


class GroupInvitation(Base, UUIDMixin, TimestampMixin):
    """Group invitation model for inviting users to join groups."""

    __tablename__ = "group_invitations"

    # Foreign keys
    group_id: Mapped[UUID] = mapped_column(
        PGUUID(as_uuid=True), ForeignKey("groups.id"), nullable=False, index=True
    )
    invited_by_id: Mapped[UUID] = mapped_column(
        PGUUID(as_uuid=True), ForeignKey("users.id"), nullable=False, index=True
    )
    invited_user_id: Mapped[UUID] = mapped_column(
        PGUUID(as_uuid=True), ForeignKey("users.id"), nullable=False, index=True
    )

    # Invitation details
    role_in_group: Mapped[str] = mapped_column(String(20), nullable=False)
    message: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Status
    status: Mapped[str] = mapped_column(
        String(20), nullable=False, default="pending"
    )  # pending, accepted, rejected, expired

    # Expiration
    expires_at: Mapped[Optional[datetime]] = mapped_column(nullable=True)

    # Relationships
    group: Mapped["Group"] = relationship("Group")
    invited_by: Mapped["User"] = relationship("User", foreign_keys=[invited_by_id])
    invited_user: Mapped["User"] = relationship("User", foreign_keys=[invited_user_id])

    def __repr__(self) -> str:
        return f"<GroupInvitation(id={self.id}, group_id={self.group_id}, invited_user_id={self.invited_user_id}, status={self.status})>"

    def is_expired(self) -> bool:
        """Check if the invitation has expired."""
        if not self.expires_at:
            return False
        return datetime.utcnow() > self.expires_at

    @classmethod
    def create_with_expiration(
        cls,
        group_id: UUID,
        invited_by_id: UUID,
        invited_user_id: UUID,
        role_in_group: str,
        message: Optional[str] = None,
        expiration_days: int = 7,
    ) -> "GroupInvitation":
        """
        Create a new invitation with expiration date.

        Args:
            group_id: Group ID
            invited_by_id: ID of user sending invitation
            invited_user_id: ID of user being invited
            role_in_group: Role to assign in group
            message: Optional message
            expiration_days: Days until expiration (default 7)

        Returns:
            GroupInvitation instance (not yet added to session)
        """
        return cls(
            group_id=group_id,
            invited_by_id=invited_by_id,
            invited_user_id=invited_user_id,
            role_in_group=role_in_group,
            message=message,
            status="pending",
            expires_at=datetime.utcnow() + timedelta(days=expiration_days),
        )
