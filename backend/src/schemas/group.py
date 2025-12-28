"""Group schemas for API requests and responses."""
from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, Field, ConfigDict

from ..models.enums import GroupMemberStatus


class GroupMemberBase(BaseModel):
    """Base schema for group members."""

    user_id: UUID = Field(..., serialization_alias="userId")
    role_in_group: str = Field(..., serialization_alias="roleInGroup")
    status: GroupMemberStatus

    model_config = ConfigDict(from_attributes=True, populate_by_name=True)


class GroupMemberResponse(GroupMemberBase):
    """Group member response with additional details."""

    id: UUID
    group_id: UUID = Field(..., serialization_alias="groupId")
    created_at: datetime = Field(..., serialization_alias="joinedAt")  # Use created_at as joinedAt

    # Include user details for convenience
    user_display_name: Optional[str] = Field(None, serialization_alias="userDisplayName")
    user_avatar_url: Optional[str] = Field(None, serialization_alias="userAvatarUrl")

    model_config = ConfigDict(from_attributes=True, populate_by_name=True)


class GroupBase(BaseModel):
    """Base schema for groups."""

    name: str = Field(..., min_length=3, max_length=100)
    description: Optional[str] = None
    settings: Optional[dict] = None


class GroupCreateRequest(GroupBase):
    """Request to create a new group."""

    # Optional: initial members to invite
    initial_members: Optional[list[UUID]] = Field(None, alias="initialMembers")

    model_config = ConfigDict(populate_by_name=True)


class GroupUpdateRequest(BaseModel):
    """Request to update a group."""

    name: Optional[str] = Field(None, min_length=3, max_length=100)
    description: Optional[str] = None
    settings: Optional[dict] = None

    model_config = ConfigDict(populate_by_name=True)


class GroupResponse(GroupBase):
    """Group response schema."""

    id: UUID
    created_by: UUID = Field(..., serialization_alias="createdBy")
    created_at: datetime = Field(..., serialization_alias="createdAt")
    updated_at: datetime = Field(..., serialization_alias="updatedAt")

    # Member count for quick display
    member_count: Optional[int] = Field(None, serialization_alias="memberCount")

    model_config = ConfigDict(from_attributes=True, populate_by_name=True)


class GroupDetailResponse(GroupResponse):
    """Detailed group response with members list."""

    members: list[GroupMemberResponse] = []

    model_config = ConfigDict(from_attributes=True, populate_by_name=True)


class GroupListResponse(BaseModel):
    """Paginated list of groups."""

    items: list[GroupResponse]
    total: int
    page: int = 1
    per_page: int = Field(20, serialization_alias="perPage")

    model_config = ConfigDict(populate_by_name=True)


class GroupInviteRequest(BaseModel):
    """Request to invite a user to a group."""

    user_id: UUID = Field(..., alias="userId")
    role_in_group: str = Field("libber", alias="roleInGroup")
    message: Optional[str] = None

    model_config = ConfigDict(populate_by_name=True)


class GroupInviteResponse(BaseModel):
    """Response after inviting a user."""

    invitation_id: UUID = Field(..., serialization_alias="invitationId")
    group_id: UUID = Field(..., serialization_alias="groupId")
    invited_user_id: UUID = Field(..., serialization_alias="invitedUserId")
    message: str

    model_config = ConfigDict(populate_by_name=True)


class GroupInvitationResponse(BaseModel):
    """Invitation response schema."""

    id: UUID
    group_id: UUID = Field(..., serialization_alias="groupId")
    group_name: str = Field(..., serialization_alias="groupName")
    invited_by_id: UUID = Field(..., serialization_alias="invitedById")
    invited_by_name: str = Field(..., serialization_alias="invitedByName")
    invited_user_id: UUID = Field(..., serialization_alias="invitedUserId")
    role_in_group: str = Field(..., serialization_alias="roleInGroup")
    message: Optional[str] = None
    status: str
    created_at: datetime = Field(..., serialization_alias="createdAt")
    expires_at: Optional[datetime] = Field(None, serialization_alias="expiresAt")

    model_config = ConfigDict(from_attributes=True, populate_by_name=True)


class GroupInvitationListResponse(BaseModel):
    """List of pending invitations."""

    items: list[GroupInvitationResponse]
    total: int

    model_config = ConfigDict(populate_by_name=True)


class InvitationActionResponse(BaseModel):
    """Response after accepting/rejecting an invitation."""

    message: str
    group_id: Optional[UUID] = Field(None, serialization_alias="groupId")

    model_config = ConfigDict(populate_by_name=True)
