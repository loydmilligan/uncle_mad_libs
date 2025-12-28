/**
 * Notification Service
 * API service for notifications
 */
import { api } from './api';
import {
  NotificationResponse,
  NotificationListResponse,
  NotificationCreateRequest,
  NotificationListParams,
  MarkAsReadResponse,
  UnreadCountResponse,
} from '../../../shared/types';

/**
 * Notification Service
 */
export const notificationService = {
  /**
   * List notifications for the current user
   */
  listNotifications: async (params?: NotificationListParams): Promise<NotificationListResponse> => {
    const queryParams: Record<string, any> = {};

    if (params?.unreadOnly !== undefined) {
      queryParams.unread_only = params.unreadOnly;
    }
    if (params?.page !== undefined) {
      queryParams.page = params.page;
    }
    if (params?.perPage !== undefined) {
      queryParams.per_page = params.perPage;
    }

    return api.get<NotificationListResponse>('/notifications', queryParams);
  },

  /**
   * Get a specific notification by ID
   */
  getNotification: async (notificationId: string): Promise<NotificationResponse> => {
    return api.get<NotificationResponse>(`/notifications/${notificationId}`);
  },

  /**
   * Get unread notification count
   */
  getUnreadCount: async (): Promise<UnreadCountResponse> => {
    return api.get<UnreadCountResponse>('/notifications/unread-count');
  },

  /**
   * Mark a notification as read
   */
  markAsRead: async (notificationId: string): Promise<NotificationResponse> => {
    return api.put<NotificationResponse>(`/notifications/${notificationId}/read`, {});
  },

  /**
   * Mark all notifications as read
   */
  markAllAsRead: async (): Promise<MarkAsReadResponse> => {
    return api.put<MarkAsReadResponse>('/notifications/read-all', {});
  },

  /**
   * Create a notification (for testing/admin purposes)
   */
  createNotification: async (
    request: NotificationCreateRequest
  ): Promise<NotificationResponse> => {
    return api.post<NotificationResponse>('/notifications', request);
  },

  /**
   * Poll for new notifications
   * Useful for implementing real-time-like updates
   */
  pollNotifications: async (
    lastNotificationId?: string
  ): Promise<NotificationListResponse> => {
    const params: Record<string, any> = {
      page: 1,
      per_page: 10,
    };

    // If we have a last notification ID, we could potentially use it
    // for filtering (would need backend support)
    // For now, just fetch the latest notifications

    return api.get<NotificationListResponse>('/notifications', params);
  },

  /**
   * Refresh unread count
   * Lightweight endpoint for updating badge counts
   */
  refreshUnreadCount: async (): Promise<number> => {
    const response = await api.get<UnreadCountResponse>('/notifications/unread-count');
    return response.unreadCount;
  },
};

export default notificationService;
