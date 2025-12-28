/**
 * Zustand Store Structure
 * Central state management for Uncle Mad Libs
 */

// Export all stores
export { useAuthStore } from './authStore';
export { useStoryStore } from './storyStore';
export { useMadLibStore } from './madlibStore';
export { useNotificationStore } from './notificationStore';

// Type definitions for store state
export type { AuthState } from './authStore';
export type { StoryState } from './storyStore';
export type { MadLibState } from './madlibStore';
export type { NotificationState } from './notificationStore';
