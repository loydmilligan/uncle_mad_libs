/**
 * Notification Store
 * Manages notification state using Zustand
 */
import { create } from 'zustand';
import {
  NotificationResponse,
  NotificationListResponse,
} from '../../../shared/types';

export interface NotificationState {
  // Notification data
  notifications: NotificationResponse[];
  unreadCount: number;
  total: number;
  currentPage: number;
  perPage: number;

  // UI state
  isLoading: boolean;
  isMarkingAsRead: boolean;
  isDropdownOpen: boolean;

  // Error state
  error: string | null;

  // Actions - Notifications
  setNotifications: (response: NotificationListResponse) => void;
  addNotification: (notification: NotificationResponse) => void;
  markNotificationAsRead: (notificationId: string) => void;
  markAllAsRead: () => void;
  removeNotification: (notificationId: string) => void;

  // Actions - Unread count
  setUnreadCount: (count: number) => void;
  incrementUnreadCount: () => void;
  decrementUnreadCount: () => void;

  // Actions - UI state
  setLoading: (loading: boolean) => void;
  setMarkingAsRead: (marking: boolean) => void;
  setDropdownOpen: (open: boolean) => void;
  toggleDropdown: () => void;

  // Actions - Pagination
  setPage: (page: number) => void;
  setPerPage: (perPage: number) => void;

  // Actions - Error
  setError: (error: string | null) => void;

  // Actions - Reset
  reset: () => void;
  clearError: () => void;
}

export const useNotificationStore = create<NotificationState>((set) => ({
  // Initial state
  notifications: [],
  unreadCount: 0,
  total: 0,
  currentPage: 1,
  perPage: 50,
  isLoading: false,
  isMarkingAsRead: false,
  isDropdownOpen: false,
  error: null,

  // Notification actions
  setNotifications: (response) =>
    set({
      notifications: response.items,
      unreadCount: response.unreadCount,
      total: response.total,
      currentPage: response.page,
      perPage: response.perPage,
      isLoading: false,
      error: null,
    }),

  addNotification: (notification) =>
    set((state) => ({
      notifications: [notification, ...state.notifications],
      unreadCount: notification.readStatus ? state.unreadCount : state.unreadCount + 1,
      total: state.total + 1,
    })),

  markNotificationAsRead: (notificationId) =>
    set((state) => {
      const notification = state.notifications.find((n) => n.id === notificationId);
      const wasUnread = notification && !notification.readStatus;

      return {
        notifications: state.notifications.map((n) =>
          n.id === notificationId
            ? { ...n, readStatus: true, readAt: new Date().toISOString() }
            : n
        ),
        unreadCount: wasUnread ? Math.max(0, state.unreadCount - 1) : state.unreadCount,
      };
    }),

  markAllAsRead: () =>
    set((state) => ({
      notifications: state.notifications.map((n) => ({
        ...n,
        readStatus: true,
        readAt: n.readAt || new Date().toISOString(),
      })),
      unreadCount: 0,
    })),

  removeNotification: (notificationId) =>
    set((state) => {
      const notification = state.notifications.find((n) => n.id === notificationId);
      const wasUnread = notification && !notification.readStatus;

      return {
        notifications: state.notifications.filter((n) => n.id !== notificationId),
        unreadCount: wasUnread ? Math.max(0, state.unreadCount - 1) : state.unreadCount,
        total: Math.max(0, state.total - 1),
      };
    }),

  // Unread count actions
  setUnreadCount: (count) => set({ unreadCount: count }),

  incrementUnreadCount: () =>
    set((state) => ({
      unreadCount: state.unreadCount + 1,
    })),

  decrementUnreadCount: () =>
    set((state) => ({
      unreadCount: Math.max(0, state.unreadCount - 1),
    })),

  // UI state actions
  setLoading: (loading) => set({ isLoading: loading }),

  setMarkingAsRead: (marking) => set({ isMarkingAsRead: marking }),

  setDropdownOpen: (open) => set({ isDropdownOpen: open }),

  toggleDropdown: () =>
    set((state) => ({
      isDropdownOpen: !state.isDropdownOpen,
    })),

  // Pagination actions
  setPage: (page) => set({ currentPage: page }),

  setPerPage: (perPage) => set({ perPage }),

  // Error action
  setError: (error) => set({ error, isLoading: false }),

  clearError: () => set({ error: null }),

  // Reset
  reset: () =>
    set({
      notifications: [],
      unreadCount: 0,
      total: 0,
      currentPage: 1,
      perPage: 50,
      isLoading: false,
      isMarkingAsRead: false,
      isDropdownOpen: false,
      error: null,
    }),
}));
