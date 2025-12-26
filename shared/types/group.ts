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
  joinedAt: string;
  user?: UserListItem;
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
 * Group member invitation
 */
export interface GroupInvitation {
  groupId: string;
  email: string;
  role: UserRole;
  message?: string;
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
