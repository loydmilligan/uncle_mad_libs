/**
 * Group Type Definitions
 * Shared types for Group entities across frontend and backend
 */

import { UserRole, GroupMemberStatus } from './enums';
import { UserListItem } from './user';

/**
 * Base Group interface
 */
export interface Group {
  id: string;
  name: string;
  description?: string;
  createdBy: string;
  settings: GroupSettings;
  createdAt: string;
  updatedAt: string;
}

/**
 * Group settings stored in JSONB
 */
export interface GroupSettings {
  // Privacy settings
  isPrivate?: boolean;
  requireApproval?: boolean;

  // Content settings
  allowLibberStoryCreation?: boolean;
  maxStoriesPerWeek?: number;

  // Notification settings
  notifyOnNewStory?: boolean;
  notifyOnNewSubmission?: boolean;

  // Moderation settings
  contentModerationLevel?: 'strict' | 'moderate' | 'relaxed';
  autoApproveSubmissions?: boolean;
}

/**
 * Group member
 */
export interface GroupMember {
  id: string;
  userId: string;
  groupId: string;
  roleInGroup: UserRole;
  status: GroupMemberStatus;
  joinedAt: string;  // Maps to created_at on backend
  userDisplayName?: string;
  userAvatarUrl?: string;
}

/**
 * Group with members
 */
export interface GroupWithMembers extends Group {
  members: GroupMember[];
  memberCount: number;
  uncleMatsCount: number;
  libbersCount: number;
}

/**
 * Group creation request
 */
export interface GroupCreation {
  name: string;
  description?: string;
  settings?: Partial<GroupSettings>;
}

/**
 * Group update request
 */
export interface GroupUpdate {
  name?: string;
  description?: string;
  settings?: Partial<GroupSettings>;
}

/**
 * Group member invitation (to invite by email)
 */
export interface GroupInvitationByEmail {
  groupId: string;
  email: string;
  role: UserRole;
  message?: string;
}

/**
 * Group invitation request (to invite by user ID)
 */
export interface GroupInviteRequest {
  userId: string;
  roleInGroup?: string;
  message?: string;
}

/**
 * Group invitation response
 */
export interface GroupInviteResponse {
  invitationId: string;
  groupId: string;
  invitedUserId: string;
  message: string;
}

/**
 * Group invitation details (from database)
 */
export interface GroupInvitation {
  id: string;
  groupId: string;
  groupName: string;
  invitedById: string;
  invitedByName: string;
  invitedUserId: string;
  roleInGroup: string;
  message?: string;
  status: string;
  createdAt: string;
  expiresAt?: string;
}

/**
 * List of group invitations
 */
export interface GroupInvitationListResponse {
  items: GroupInvitation[];
  total: number;
}

/**
 * Invitation action response
 */
export interface InvitationActionResponse {
  message: string;
  groupId?: string;
}

/**
 * Group member addition request
 */
export interface AddGroupMember {
  userId: string;
  roleInGroup: UserRole;
}

/**
 * Group member update request
 */
export interface UpdateGroupMember {
  roleInGroup?: UserRole;
  status?: GroupMemberStatus;
}

/**
 * Group list item (for browsing/search)
 */
export interface GroupListItem {
  id: string;
  name: string;
  description?: string;
  memberCount: number;
  uncleMatsCount: number;
  libbersCount: number;
  createdAt: string;
  isPrivate: boolean;
  isMember: boolean;
}

/**
 * Paginated list response for groups
 */
export interface GroupListResponse {
  items: Group[];
  total: number;
  page: number;
  perPage: number;
}

/**
 * Group statistics
 */
export interface GroupStats {
  totalStories: number;
  totalMadLibs: number;
  totalSessions: number;
  activeMembers: number;
  storiesThisWeek: number;
  sessionsThisWeek: number;
}

/**
 * Group with statistics
 */
export interface GroupWithStats extends GroupWithMembers {
  stats: GroupStats;
}
