/**
 * User Type Definitions
 * Shared types for User entities across frontend and backend
 */

import { UserRole } from './enums';

/**
 * Base User interface
 */
export interface User {
  id: string;
  email: string;
  displayName: string;
  role: UserRole;
  avatarUrl?: string;
  age?: number;
  createdAt: string;
  updatedAt: string;
  lastLogin?: string;
}

/**
 * User preferences stored in JSONB
 */
export interface UserPreferences {
  // Notification settings
  emailNotifications?: boolean;
  pushNotifications?: boolean;

  // UI preferences
  theme?: 'light' | 'dark';
  language?: string;

  // Uncle Mat specific preferences
  defaultStoryLength?: 'short' | 'medium' | 'long';
  defaultBlankDifficulty?: 'easy' | 'medium' | 'hard';

  // Libber specific preferences
  favoriteCategories?: string[];
  difficultyLevel?: 'beginner' | 'intermediate' | 'advanced';
}

/**
 * User registration request
 */
export interface UserRegistration {
  email: string;
  password: string;
  displayName: string;
  role: UserRole;
  age?: number;
}

/**
 * User login request
 */
export interface UserLogin {
  email: string;
  password: string;
}

/**
 * User profile update request
 */
export interface UserProfileUpdate {
  displayName?: string;
  avatarUrl?: string;
  age?: number;
  preferences?: Partial<UserPreferences>;
}

/**
 * User with detailed statistics (for profile pages)
 */
export interface UserWithStats extends User {
  stats: {
    // Uncle Mat stats
    storiesCreated?: number;
    madLibsCreated?: number;
    totalViews?: number;

    // Libber stats
    sessionsCompleted?: number;
    wordsLearned?: number;
    favoriteWords?: string[];
    achievements?: string[];
  };
}

/**
 * User list item (for group member lists, etc.)
 */
export interface UserListItem {
  id: string;
  displayName: string;
  role: UserRole;
  avatarUrl?: string;
  age?: number;
}

/**
 * User search result
 */
export interface UserSearchResult {
  id: string;
  displayName: string;
  email: string;
  role: UserRole;
  avatarUrl?: string;
}
