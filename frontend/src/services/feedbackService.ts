/**
 * Feedback Service
 * API service for sending and receiving feedback messages
 */
import { api } from './api';
import {
  FeedbackMessage,
  FeedbackMessageCreate,
  FeedbackListResponse,
  FeedbackMarkReadResponse,
} from '../../../shared/types';

/**
 * Feedback Service
 */
export const feedbackService = {
  /**
   * Send feedback to a Libber about their submission
   */
  sendFeedback: async (
    submissionId: string,
    feedbackData: FeedbackMessageCreate
  ): Promise<FeedbackMessage> => {
    return api.post<FeedbackMessage>(`/submissions/${submissionId}/feedback`, feedbackData);
  },

  /**
   * Get all feedback for the current Libber
   */
  getLibberFeedback: async (
    unreadOnly: boolean = false,
    limit: number = 50,
    offset: number = 0
  ): Promise<FeedbackListResponse> => {
    return api.get<FeedbackListResponse>('/libbers/feedback', {
      unread_only: unreadOnly,
      limit,
      offset,
    });
  },

  /**
   * Mark a feedback message as read
   */
  markAsRead: async (feedbackId: string): Promise<FeedbackMessage> => {
    return api.post<FeedbackMessage>(`/feedback/${feedbackId}/read`, {});
  },

  /**
   * Mark all feedback messages as read
   */
  markAllAsRead: async (): Promise<FeedbackMarkReadResponse> => {
    return api.post<FeedbackMarkReadResponse>('/libbers/feedback/read-all', {});
  },

  /**
   * Get feedback for a specific submission
   */
  getSubmissionFeedback: async (submissionId: string): Promise<FeedbackMessage[]> => {
    return api.get<FeedbackMessage[]>(`/submissions/${submissionId}/feedback`);
  },

  /**
   * Delete a feedback message (Uncle Mat only)
   */
  deleteFeedback: async (feedbackId: string): Promise<void> => {
    return api.delete<void>(`/feedback/${feedbackId}`);
  },
};

/**
 * Helper function to filter unread feedback
 */
export function getUnreadFeedback(feedback: FeedbackMessage[]): FeedbackMessage[] {
  return feedback.filter((f) => !f.is_read);
}

/**
 * Helper function to group feedback by submission
 */
export function groupFeedbackBySubmission(
  feedback: FeedbackMessage[]
): Map<string, FeedbackMessage[]> {
  const grouped = new Map<string, FeedbackMessage[]>();

  feedback.forEach((f) => {
    const existing = grouped.get(f.submission_id) || [];
    grouped.set(f.submission_id, [...existing, f]);
  });

  return grouped;
}

/**
 * Helper function to sort feedback by date (newest first)
 */
export function sortFeedbackByDate(feedback: FeedbackMessage[]): FeedbackMessage[] {
  return [...feedback].sort((a, b) => {
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });
}

/**
 * Helper function to check if feedback is recent (within 24 hours)
 */
export function isRecentFeedback(feedback: FeedbackMessage): boolean {
  const createdAt = new Date(feedback.created_at);
  const now = new Date();
  const diffHours = (now.getTime() - createdAt.getTime()) / (1000 * 60 * 60);
  return diffHours < 24;
}
