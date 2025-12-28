"""Group management service."""
import logging
from typing import Optional
from uuid import UUID

from sqlalchemy.orm import Session, joinedload
from sqlalchemy import func

from ..models.group import Group
from ..models.group_member import GroupMember
from ..models.user import User
from ..models.enums import GroupMemberStatus

logger = logging.getLogger(__name__)


class GroupService:
    """Service for group management operations."""

    @staticmethod
    def create_group(
        db: Session,
        name: str,
        created_by: UUID,
        description: Optional[str] = None,
        settings: Optional[dict] = None,
    ) -> Group:
        """
        Create a new group and add creator as first member.

        Args:
            db: Database session
            name: Group name
            created_by: Creator user ID
            description: Group description
            settings: Group settings

        Returns:
            Created Group instance
        """
        # Create group
        group = Group(
            name=name,
            description=description,
            created_by=created_by,
            settings=settings or {},
        )

        db.add(group)
        db.flush()  # Get the group ID

        # Add creator as first member (role based on their user role)
        creator = db.query(User).filter(User.id == created_by).first()
        if not creator:
            raise ValueError(f"User {created_by} not found")

        member = GroupMember(
            group_id=group.id,
            user_id=created_by,
            role_in_group=creator.role.value,
            status=GroupMemberStatus.ACTIVE,
        )

        db.add(member)
        db.commit()
        db.refresh(group)

        logger.info(f"Created group {group.id} by user {created_by}")
        return group

    @staticmethod
    def get_group(db: Session, group_id: UUID) -> Optional[Group]:
        """Get a group by ID."""
        return db.query(Group).filter(Group.id == group_id).first()

    @staticmethod
    def get_user_groups(
        db: Session,
        user_id: UUID,
        status: Optional[GroupMemberStatus] = None,
        limit: int = 50,
        offset: int = 0,
    ) -> tuple[list[Group], int]:
        """
        Get groups that a user is a member of.

        Args:
            db: Database session
            user_id: User ID
            status: Filter by member status
            limit: Max groups to return
            offset: Offset for pagination

        Returns:
            Tuple of (groups list, total count)
        """
        # Base query
        query = (
            db.query(Group)
            .join(GroupMember, Group.id == GroupMember.group_id)
            .filter(GroupMember.user_id == user_id)
        )

        if status:
            query = query.filter(GroupMember.status == status)

        # Get total count
        total = query.count()

        # Get paginated results
        groups = query.order_by(Group.created_at.desc()).offset(offset).limit(limit).all()

        return groups, total

    @staticmethod
    def update_group(
        db: Session,
        group_id: UUID,
        name: Optional[str] = None,
        description: Optional[str] = None,
        settings: Optional[dict] = None,
    ) -> Optional[Group]:
        """
        Update a group's details.

        Args:
            db: Database session
            group_id: Group ID
            name: New name (optional)
            description: New description (optional)
            settings: New settings (optional)

        Returns:
            Updated Group or None if not found
        """
        group = db.query(Group).filter(Group.id == group_id).first()
        if not group:
            return None

        if name is not None:
            group.name = name
        if description is not None:
            group.description = description
        if settings is not None:
            group.settings = settings

        db.commit()
        db.refresh(group)

        logger.info(f"Updated group {group_id}")
        return group

    @staticmethod
    def add_member(
        db: Session,
        group_id: UUID,
        user_id: UUID,
        role_in_group: str,
        status: GroupMemberStatus = GroupMemberStatus.ACTIVE,
    ) -> GroupMember:
        """
        Add a member to a group.

        Args:
            db: Database session
            group_id: Group ID
            user_id: User ID to add
            role_in_group: Role in this group
            status: Member status

        Returns:
            Created GroupMember instance
        """
        # Check if already a member
        existing = (
            db.query(GroupMember)
            .filter(
                GroupMember.group_id == group_id,
                GroupMember.user_id == user_id,
            )
            .first()
        )

        if existing:
            # Update status if re-adding
            existing.status = status
            existing.role_in_group = role_in_group
            db.commit()
            db.refresh(existing)
            logger.info(f"Updated member {user_id} in group {group_id}")
            return existing

        member = GroupMember(
            group_id=group_id,
            user_id=user_id,
            role_in_group=role_in_group,
            status=status,
        )

        db.add(member)
        db.commit()
        db.refresh(member)

        logger.info(f"Added member {user_id} to group {group_id}")
        return member

    @staticmethod
    def remove_member(
        db: Session,
        group_id: UUID,
        user_id: UUID,
    ) -> bool:
        """
        Remove a member from a group.

        Args:
            db: Database session
            group_id: Group ID
            user_id: User ID to remove

        Returns:
            True if removed, False if not found
        """
        member = (
            db.query(GroupMember)
            .filter(
                GroupMember.group_id == group_id,
                GroupMember.user_id == user_id,
            )
            .first()
        )

        if not member:
            return False

        # Check if this is the last uncle_mat
        uncle_mat_count = (
            db.query(GroupMember)
            .filter(
                GroupMember.group_id == group_id,
                GroupMember.role_in_group == "uncle_mat",
                GroupMember.status == GroupMemberStatus.ACTIVE,
            )
            .count()
        )

        if member.role_in_group == "uncle_mat" and uncle_mat_count <= 1:
            raise ValueError("Cannot remove the last Uncle Mat from the group")

        db.delete(member)
        db.commit()

        logger.info(f"Removed member {user_id} from group {group_id}")
        return True

    @staticmethod
    def get_group_members(
        db: Session,
        group_id: UUID,
        status: Optional[GroupMemberStatus] = None,
    ) -> list[GroupMember]:
        """
        Get all members of a group.

        Args:
            db: Database session
            group_id: Group ID
            status: Filter by status (optional)

        Returns:
            List of GroupMember instances with user data loaded
        """
        query = (
            db.query(GroupMember)
            .options(joinedload(GroupMember.user))
            .filter(GroupMember.group_id == group_id)
        )

        if status:
            query = query.filter(GroupMember.status == status)

        return query.order_by(GroupMember.created_at).all()

    @staticmethod
    def is_member(
        db: Session,
        group_id: UUID,
        user_id: UUID,
        status: Optional[GroupMemberStatus] = None,
    ) -> bool:
        """
        Check if a user is a member of a group.

        Args:
            db: Database session
            group_id: Group ID
            user_id: User ID
            status: Required status (optional)

        Returns:
            True if user is a member with the specified status
        """
        query = (
            db.query(GroupMember)
            .filter(
                GroupMember.group_id == group_id,
                GroupMember.user_id == user_id,
            )
        )

        if status:
            query = query.filter(GroupMember.status == status)

        return query.first() is not None

    @staticmethod
    def get_member_count(db: Session, group_id: UUID) -> int:
        """Get the number of active members in a group."""
        return (
            db.query(GroupMember)
            .filter(
                GroupMember.group_id == group_id,
                GroupMember.status == GroupMemberStatus.ACTIVE,
            )
            .count()
        )


group_service = GroupService()
