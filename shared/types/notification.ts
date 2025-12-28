/**
 * Notification Type Definitions
 * Types for notification system
 */

import { NotificationType, NotificationChannel, RelatedEntityType } from './enums';

/**
 * Notification response from API
 */
export interface NotificationResponse {
  id: string;
  userId: string;
  notificationType: NotificationType;
  title: string;
  body: string;
  relatedEntityType?: RelatedEntityType;
  relatedEntityId?: string;
  readStatus: boolean;
  sentVia: string[];
  createdAt: string;
  sentAt?: string;
  readAt?: string;
}

/**
 * Paginated list of notifications
 */
export interface NotificationListResponse {
  items: NotificationResponse[];
  total: number;
  page: number;
  perPage: number;
  unreadCount: number;
}

/**
 * Request to create a notification (for testing/admin)
 */
export interface NotificationCreateRequest {
  userId: string;
  notificationType: NotificationType;
  title: string;
  body: string;
  channels?: NotificationChannel[];
  relatedEntityType?: RelatedEntityType;
  relatedEntityId?: string;
  priority?: number;
}

/**
 * Request to mark notification(s) as read
 */
export interface MarkAsReadRequest {
  notificationIds?: string[];
  markAll?: boolean;
}

/**
 * Response after marking notifications as read
 */
export interface MarkAsReadResponse {
  markedCount: number;
  message: string;
}

/**
 * Response with unread notification count
 */
export interface UnreadCountResponse {
  unreadCount: number;
}

/**
 * Query parameters for listing notifications
 */
export interface NotificationListParams {
  unreadOnly?: boolean;
  page?: number;
  perPage?: number;
}

/**
 * Display labels for notification types
 */
export const NotificationTypeLabels: Record<NotificationType, string> = {
  [NotificationType.NEW_BLANKS]: 'New Story Ready',
  [NotificationType.VIDEO_READY]: 'Video Ready',
  [NotificationType.STORY_COMPLETE]: 'Story Complete',
  [NotificationType.FEEDBACK_RECEIVED]: 'Feedback Received',
  [NotificationType.SESSION_REMINDER]: 'Session Reminder',
};

/**
 * Icons for notification types (emoji or icon name)
 */
export const NotificationTypeIcons: Record<NotificationType, string> = {
  [NotificationType.NEW_BLANKS]: '📝',
  [NotificationType.VIDEO_READY]: '🎬',
  [NotificationType.STORY_COMPLETE]: '📚',
  [NotificationType.FEEDBACK_RECEIVED]: '💌',
  [NotificationType.SESSION_REMINDER]: '⏰',
};

/**
 * Color schemes for notification types (for Chakra UI)
 */
export const NotificationTypeColors: Record<NotificationType, string> = {
  [NotificationType.NEW_BLANKS]: 'purple',
  [NotificationType.VIDEO_READY]: 'green',
  [NotificationType.STORY_COMPLETE]: 'blue',
  [NotificationType.FEEDBACK_RECEIVED]: 'pink',
  [NotificationType.SESSION_REMINDER]: 'orange',
};

/**
 * Helper to get notification route based on type and related entity
 */
export const getNotificationRoute = (notification: NotificationResponse): string | null => {
  if (!notification.relatedEntityId) {
    return null;
  }

  switch (notification.notificationType) {
    case NotificationType.NEW_BLANKS:
      return `/libber/sessions/${notification.relatedEntityId}`;
    case NotificationType.VIDEO_READY:
      return `/libber/videos/${notification.relatedEntityId}`;
    case NotificationType.STORY_COMPLETE:
      return `/libber/storybooks/${notification.relatedEntityId}`;
    case NotificationType.FEEDBACK_RECEIVED:
      return '/libber/feedback';
    case NotificationType.SESSION_REMINDER:
      return `/libber/sessions/${notification.relatedEntityId}`;
    default:
      return null;
  }
};

/**
 * Helper to format notification timestamp
 */
export const formatNotificationTime = (timestamp: string): string => {
  const date = new Date(timestamp);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) {
    return 'Just now';
  } else if (diffMins < 60) {
    return `${diffMins}m ago`;
  } else if (diffHours < 24) {
    return `${diffHours}h ago`;
  } else if (diffDays < 7) {
    return `${diffDays}d ago`;
  } else {
    return date.toLocaleDateString();
  }
};
