"""Group API endpoints."""
import logging
from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

logger = logging.getLogger(__name__)

from ...database import get_db
from ...middleware.auth import get_current_active_user
from ...models.user import User
from ...models.enums import GroupMemberStatus
from ...schemas.group import (
    GroupCreateRequest,
    GroupUpdateRequest,
    GroupResponse,
    GroupDetailResponse,
    GroupListResponse,
    GroupInviteRequest,
    GroupInviteResponse,
    GroupMemberResponse,
)
from ...services.group_service import group_service
from ...services.notification_service import notification_service
from ...services.story_service import story_service
from ...models.group_invitation import GroupInvitation
from ...models.enums import NotificationType, NotificationChannel
from ...schemas.story import StoryResponse, ActiveStoryResponse, SetActiveStoryRequest

router = APIRouter(prefix="/groups", tags=["groups"])


@router.post("", response_model=GroupResponse, status_code=status.HTTP_201_CREATED)
async def create_group(
    group_data: GroupCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """
    Create a new group.

    The current user will be added as the first member with their role.

    Args:
        group_data: Group creation data
        db: Database session
        current_user: Current authenticated user

    Returns:
        Created group

    Raises:
        HTTPException: If validation fails
    """
    # Create group
    group = group_service.create_group(
        db=db,
        name=group_data.name,
        created_by=current_user.id,
        description=group_data.description,
        settings=group_data.settings,
    )

    # Add member count
    member_count = group_service.get_member_count(db, group.id)

    response = GroupResponse.model_validate(group)
    response.member_count = member_count

    return response


@router.get("", response_model=GroupListResponse)
async def list_groups(
    page: int = Query(1, ge=1, description="Page number"),
    per_page: int = Query(20, ge=1, le=100, description="Items per page"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """
    List all groups the current user is a member of.

    Args:
        page: Page number
        per_page: Items per page
        db: Database session
        current_user: Current authenticated user

    Returns:
        Paginated list of groups
    """
    offset = (page - 1) * per_page

    groups, total = group_service.get_user_groups(
        db=db,
        user_id=current_user.id,
        status=GroupMemberStatus.ACTIVE,
        limit=per_page,
        offset=offset,
    )

    # Add member counts
    items = []
    for group in groups:
        group_response = GroupResponse.model_validate(group)
        group_response.member_count = group_service.get_member_count(db, group.id)
        items.append(group_response)

    return GroupListResponse(
        items=items,
        total=total,
        page=page,
        per_page=per_page,
    )


@router.get("/{group_id}", response_model=GroupDetailResponse)
async def get_group(
    group_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """
    Get detailed information about a specific group.

    Args:
        group_id: Group ID
        db: Database session
        current_user: Current authenticated user

    Returns:
        Group details with members list

    Raises:
        HTTPException: If group not found or user is not a member
    """
    # Check if user is a member
    if not group_service.is_member(db, group_id, current_user.id, GroupMemberStatus.ACTIVE):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not a member of this group",
        )

    group = group_service.get_group(db, group_id)
    if not group:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Group not found",
        )

    # Get members with user details
    members = group_service.get_group_members(db, group_id, GroupMemberStatus.ACTIVE)

    # Build member responses with user details
    member_responses = []
    for member in members:
        member_response = GroupMemberResponse.model_validate(member)
        # Add user display details
        if member.user:
            member_response.user_display_name = member.user.display_name
            member_response.user_avatar_url = member.user.avatar_url
        member_responses.append(member_response)

    # Build group response
    group_response = GroupDetailResponse.model_validate(group)
    group_response.members = member_responses
    group_response.member_count = len(member_responses)

    return group_response


@router.put("/{group_id}", response_model=GroupResponse)
async def update_group(
    group_id: UUID,
    group_data: GroupUpdateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """
    Update a group's details.

    Only the group creator or an Uncle Mat member can update the group.

    Args:
        group_id: Group ID
        group_data: Update data
        db: Database session
        current_user: Current authenticated user

    Returns:
        Updated group

    Raises:
        HTTPException: If group not found or user lacks permission
    """
    group = group_service.get_group(db, group_id)
    if not group:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Group not found",
        )

    # Check if user is creator or uncle_mat
    is_creator = group.created_by == current_user.id
    is_uncle_mat = False

    # Check if user is an uncle_mat member
    members = group_service.get_group_members(db, group_id, GroupMemberStatus.ACTIVE)
    for member in members:
        if member.user_id == current_user.id and member.role_in_group == "uncle_mat":
            is_uncle_mat = True
            break

    if not (is_creator or is_uncle_mat):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the group creator or Uncle Mat members can update the group",
        )

    # Update group
    updated_group = group_service.update_group(
        db=db,
        group_id=group_id,
        name=group_data.name,
        description=group_data.description,
        settings=group_data.settings,
    )

    if not updated_group:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Group not found",
        )

    # Add member count
    member_count = group_service.get_member_count(db, group_id)

    response = GroupResponse.model_validate(updated_group)
    response.member_count = member_count

    return response


@router.post("/{group_id}/invite", response_model=GroupInviteResponse, status_code=status.HTTP_201_CREATED)
async def invite_member(
    group_id: UUID,
    invite_data: GroupInviteRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """
    Invite a user to join the group.

    Only Uncle Mat members can invite others.

    Args:
        group_id: Group ID
        invite_data: Invitation data
        db: Database session
        current_user: Current authenticated user

    Returns:
        Invitation details

    Raises:
        HTTPException: If group not found, user lacks permission, or invitation fails
    """
    # Check if group exists
    group = group_service.get_group(db, group_id)
    if not group:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Group not found",
        )

    # Check if current user is an uncle_mat member
    members = group_service.get_group_members(db, group_id, GroupMemberStatus.ACTIVE)
    is_uncle_mat = False
    for member in members:
        if member.user_id == current_user.id and member.role_in_group == "uncle_mat":
            is_uncle_mat = True
            break

    if not is_uncle_mat:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Uncle Mat members can invite others to the group",
        )

    # Check if invited user exists
    invited_user = db.query(User).filter(User.id == invite_data.user_id).first()
    if not invited_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User to invite not found",
        )

    # Check if user is already a member
    if group_service.is_member(db, group_id, invite_data.user_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User is already a member of this group",
        )

    # Check for existing pending invitation
    existing_invitation = (
        db.query(GroupInvitation)
        .filter(
            GroupInvitation.group_id == group_id,
            GroupInvitation.invited_user_id == invite_data.user_id,
            GroupInvitation.status == "pending",
        )
        .first()
    )

    if existing_invitation:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An invitation for this user is already pending",
        )

    # Create invitation
    invitation = GroupInvitation.create_with_expiration(
        group_id=group_id,
        invited_by_id=current_user.id,
        invited_user_id=invite_data.user_id,
        role_in_group=invite_data.role_in_group,
        message=invite_data.message,
        expiration_days=7,
    )

    db.add(invitation)
    db.commit()
    db.refresh(invitation)

    # Send notification to invited user (T259f)
    try:
        await notification_service.create_notification(
            db=db,
            user_id=invite_data.user_id,
            notification_type=NotificationType.FEEDBACK_RECEIVED,  # We'll use this temporarily, should create GROUP_INVITE type
            title=f"Invitation to join {group.name}",
            body=f"{current_user.display_name} invited you to join the group '{group.name}'",
            channels=[NotificationChannel.PUSH, NotificationChannel.EMAIL, NotificationChannel.IN_APP],
            related_entity_type=None,
            related_entity_id=invitation.id,
            priority=4,
        )
    except Exception as e:
        logger.error(f"Failed to send invitation notification: {e}")
        # Don't fail the invitation if notification fails

    return GroupInviteResponse(
        invitation_id=invitation.id,
        group_id=group_id,
        invited_user_id=invite_data.user_id,
        message=f"Invitation sent to {invited_user.display_name}",
    )


@router.get("/{group_id}/active-story", response_model=ActiveStoryResponse)
async def get_active_story(
    group_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """
    Get the currently active story for a group.

    Returns the story that is currently active for Libber interaction.
    Only one story can be active per group at a time.

    Args:
        group_id: Group ID
        db: Database session
        current_user: Current authenticated user

    Returns:
        Active story response with story details (or null if no active story)

    Raises:
        HTTPException: If group not found or user is not a member
    """
    # Check if user is a member of the group
    if not group_service.is_member(db, group_id, current_user.id, GroupMemberStatus.ACTIVE):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not a member of this group",
        )

    # Check if group exists
    group = group_service.get_group(db, group_id)
    if not group:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Group not found",
        )

    # Get active story
    active_story = story_service.get_active_story(db, group_id)

    if active_story:
        return ActiveStoryResponse(
            story=StoryResponse.model_validate(active_story),
            has_active_story=True,
        )
    else:
        return ActiveStoryResponse(
            story=None,
            has_active_story=False,
        )


@router.put("/{group_id}/active-story", response_model=ActiveStoryResponse)
async def set_active_story(
    group_id: UUID,
    request: SetActiveStoryRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """
    Set the active story for a group.

    When a story is made active, Libbers in the group can interact with it.
    When switching to a different story, the previous story's state is preserved
    and will resume from that point if made active again.

    Only Uncle Mats can change the active story.

    Args:
        group_id: Group ID
        request: Contains story_id to set as active, or null to clear
        db: Database session
        current_user: Current authenticated user

    Returns:
        Active story response with the newly active story

    Raises:
        HTTPException: If not authorized or validation fails
    """
    # Check if user is an Uncle Mat member of the group
    if current_user.role.value != 'uncle_mat':
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Uncle Mats can change the active story",
        )

    if not group_service.is_member(db, group_id, current_user.id, GroupMemberStatus.ACTIVE):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not a member of this group",
        )

    # Check if group exists
    group = group_service.get_group(db, group_id)
    if not group:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Group not found",
        )

    try:
        active_story = story_service.set_active_story(
            db=db,
            group_id=group_id,
            story_id=request.story_id,
            user_id=current_user.id,
        )

        if active_story:
            logger.info(f"User {current_user.id} set active story to {active_story.id} for group {group_id}")
            return ActiveStoryResponse(
                story=StoryResponse.model_validate(active_story),
                has_active_story=True,
            )
        else:
            logger.info(f"User {current_user.id} cleared active story for group {group_id}")
            return ActiveStoryResponse(
                story=None,
                has_active_story=False,
            )
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
        )
