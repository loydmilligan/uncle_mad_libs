"""Group invitation API endpoints."""
import logging
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ...database import get_db
from ...middleware.auth import get_current_active_user
from ...models.user import User
from ...models.group_invitation import GroupInvitation
from ...models.enums import GroupMemberStatus
from ...schemas.group import (
    GroupInvitationListResponse,
    GroupInvitationResponse,
    InvitationActionResponse,
)
from ...services.group_service import group_service

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/invitations", tags=["invitations"])


@router.get("", response_model=GroupInvitationListResponse)
async def list_invitations(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """
    List all pending invitations for the current user.

    Args:
        db: Database session
        current_user: Current authenticated user

    Returns:
        List of pending invitations
    """
    # Get pending invitations for current user
    invitations = (
        db.query(GroupInvitation)
        .filter(
            GroupInvitation.invited_user_id == current_user.id,
            GroupInvitation.status == "pending",
        )
        .order_by(GroupInvitation.created_at.desc())
        .all()
    )

    # Filter out expired invitations
    valid_invitations = [inv for inv in invitations if not inv.is_expired()]

    # Build responses with group and user details
    invitation_responses = []
    for invitation in valid_invitations:
        response = GroupInvitationResponse(
            id=invitation.id,
            group_id=invitation.group_id,
            group_name=invitation.group.name if invitation.group else "Unknown Group",
            invited_by_id=invitation.invited_by_id,
            invited_by_name=invitation.invited_by.display_name if invitation.invited_by else "Unknown",
            invited_user_id=invitation.invited_user_id,
            role_in_group=invitation.role_in_group,
            message=invitation.message,
            status=invitation.status,
            created_at=invitation.created_at,
            expires_at=invitation.expires_at,
        )
        invitation_responses.append(response)

    return GroupInvitationListResponse(
        items=invitation_responses,
        total=len(invitation_responses),
    )


@router.post("/{invitation_id}/accept", response_model=InvitationActionResponse)
async def accept_invitation(
    invitation_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """
    Accept a group invitation.

    Args:
        invitation_id: Invitation ID
        db: Database session
        current_user: Current authenticated user

    Returns:
        Success message with group ID

    Raises:
        HTTPException: If invitation not found, expired, or unauthorized
    """
    # Get invitation
    invitation = (
        db.query(GroupInvitation)
        .filter(
            GroupInvitation.id == invitation_id,
            GroupInvitation.invited_user_id == current_user.id,
        )
        .first()
    )

    if not invitation:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Invitation not found or you don't have permission to access it",
        )

    # Check if invitation is still pending
    if invitation.status != "pending":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invitation has already been {invitation.status}",
        )

    # Check if invitation is expired
    if invitation.is_expired():
        invitation.status = "expired"
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invitation has expired",
        )

    # Add user to group
    try:
        group_service.add_member(
            db=db,
            group_id=invitation.group_id,
            user_id=current_user.id,
            role_in_group=invitation.role_in_group,
            status=GroupMemberStatus.ACTIVE,
        )

        # Update invitation status
        invitation.status = "accepted"
        db.commit()

        logger.info(f"User {current_user.id} accepted invitation {invitation_id}")

        return InvitationActionResponse(
            message="You have successfully joined the group",
            group_id=invitation.group_id,
        )

    except Exception as e:
        logger.error(f"Failed to accept invitation {invitation_id}: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to accept invitation",
        )


@router.post("/{invitation_id}/reject", response_model=InvitationActionResponse)
async def reject_invitation(
    invitation_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """
    Reject a group invitation.

    Args:
        invitation_id: Invitation ID
        db: Database session
        current_user: Current authenticated user

    Returns:
        Success message

    Raises:
        HTTPException: If invitation not found or unauthorized
    """
    # Get invitation
    invitation = (
        db.query(GroupInvitation)
        .filter(
            GroupInvitation.id == invitation_id,
            GroupInvitation.invited_user_id == current_user.id,
        )
        .first()
    )

    if not invitation:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Invitation not found or you don't have permission to access it",
        )

    # Check if invitation is still pending
    if invitation.status != "pending":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invitation has already been {invitation.status}",
        )

    # Update invitation status
    invitation.status = "rejected"
    db.commit()

    logger.info(f"User {current_user.id} rejected invitation {invitation_id}")

    return InvitationActionResponse(
        message="Invitation rejected",
        group_id=None,
    )
