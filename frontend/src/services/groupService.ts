/**
 * Group Service
 * API service for group management and invitations
 */
import { api } from './api';
import {
  Group,
  GroupWithMembers,
  GroupCreation,
  GroupUpdate,
  GroupListResponse,
  GroupInviteRequest,
  GroupInviteResponse,
  GroupInvitation,
  GroupInvitationListResponse,
  InvitationActionResponse,
  Story,
} from '../../../shared/types';

/**
 * Active story response
 */
export interface ActiveStoryResponse {
  story: Story | null;
  hasActiveStory: boolean;
}

/**
 * Query parameters for listing groups
 */
export interface GroupListParams {
  page?: number;
  perPage?: number;
}

/**
 * Group Service
 */
export const groupService = {
  /**
   * Create a new group
   */
  createGroup: async (data: GroupCreation): Promise<Group> => {
    return api.post<Group>('/groups', data);
  },

  /**
   * List all groups the current user is a member of
   */
  listGroups: async (params?: GroupListParams): Promise<GroupListResponse> => {
    const queryParams: Record<string, any> = {};

    if (params?.page !== undefined) {
      queryParams.page = params.page;
    }
    if (params?.perPage !== undefined) {
      queryParams.per_page = params.perPage;
    }

    return api.get<GroupListResponse>('/groups', queryParams);
  },

  /**
   * Get detailed information about a specific group
   */
  getGroup: async (groupId: string): Promise<GroupWithMembers> => {
    return api.get<GroupWithMembers>(`/groups/${groupId}`);
  },

  /**
   * Update a group's details
   */
  updateGroup: async (groupId: string, data: GroupUpdate): Promise<Group> => {
    return api.put<Group>(`/groups/${groupId}`, data);
  },

  /**
   * Invite a user to join the group
   */
  inviteMember: async (
    groupId: string,
    data: GroupInviteRequest
  ): Promise<GroupInviteResponse> => {
    return api.post<GroupInviteResponse>(`/groups/${groupId}/invite`, data);
  },

  /**
   * List all pending invitations for the current user
   */
  listInvitations: async (): Promise<GroupInvitationListResponse> => {
    return api.get<GroupInvitationListResponse>('/invitations');
  },

  /**
   * Accept a group invitation
   */
  acceptInvitation: async (invitationId: string): Promise<InvitationActionResponse> => {
    return api.post<InvitationActionResponse>(`/invitations/${invitationId}/accept`, {});
  },

  /**
   * Reject a group invitation
   */
  rejectInvitation: async (invitationId: string): Promise<InvitationActionResponse> => {
    return api.post<InvitationActionResponse>(`/invitations/${invitationId}/reject`, {});
  },

  /**
   * Leave a group (remove self as member)
   */
  leaveGroup: async (groupId: string): Promise<void> => {
    // This would need a corresponding backend endpoint
    return api.delete(`/groups/${groupId}/leave`);
  },

  /**
   * Remove a member from a group (admin only)
   */
  removeMember: async (groupId: string, userId: string): Promise<void> => {
    // This would need a corresponding backend endpoint
    return api.delete(`/groups/${groupId}/members/${userId}`);
  },

  /**
   * Get the active story for a group
   */
  getActiveStory: async (groupId: string): Promise<ActiveStoryResponse> => {
    return api.get<ActiveStoryResponse>(`/groups/${groupId}/active-story`);
  },

  /**
   * Set the active story for a group
   * @param groupId - The group ID
   * @param storyId - Story ID to set as active, or null to clear
   */
  setActiveStory: async (
    groupId: string,
    storyId: string | null
  ): Promise<ActiveStoryResponse> => {
    return api.put<ActiveStoryResponse>(`/groups/${groupId}/active-story`, {
      storyId,
    });
  },
};

export default groupService;
