/**
 * Review Store
 * State management for submission review and feedback
 */
import { create } from 'zustand';
import {
  MadLibSubmissionsResponse,
  BlankSubmissionsResponse,
  BlankReview,
  SubmissionDetail,
  SubmissionStatistics,
  FeedbackMessage,
} from '../../../shared/types';

interface ReviewState {
  // Current review data
  currentMadLib: MadLibSubmissionsResponse | null;
  currentBlank: BlankSubmissionsResponse | null;
  selectedSubmissions: Set<string>;
  statistics: SubmissionStatistics | null;

  // Feedback
  feedbackList: FeedbackMessage[];
  unreadCount: number;

  // Loading states
  isLoadingSubmissions: boolean;
  isLoadingBlank: boolean;
  isLoadingStats: boolean;
  isLoadingFeedback: boolean;

  // Actions
  setCurrentMadLib: (madLib: MadLibSubmissionsResponse | null) => void;
  setCurrentBlank: (blank: BlankSubmissionsResponse | null) => void;
  setStatistics: (stats: SubmissionStatistics | null) => void;
  setFeedbackList: (feedback: FeedbackMessage[], unreadCount: number) => void;

  toggleSubmissionSelection: (submissionId: string) => void;
  clearSubmissionSelection: () => void;
  selectAllSubmissions: (blank: BlankReview) => void;

  setLoadingSubmissions: (loading: boolean) => void;
  setLoadingBlank: (loading: boolean) => void;
  setLoadingStats: (loading: boolean) => void;
  setLoadingFeedback: (loading: boolean) => void;

  markFeedbackAsRead: (feedbackId: string) => void;
  markAllFeedbackAsRead: () => void;

  reset: () => void;
}

export const useReviewStore = create<ReviewState>((set, get) => ({
  // Initial state
  currentMadLib: null,
  currentBlank: null,
  selectedSubmissions: new Set(),
  statistics: null,
  feedbackList: [],
  unreadCount: 0,
  isLoadingSubmissions: false,
  isLoadingBlank: false,
  isLoadingStats: false,
  isLoadingFeedback: false,

  // Actions
  setCurrentMadLib: (madLib) => set({ currentMadLib: madLib }),

  setCurrentBlank: (blank) => set({ currentBlank: blank }),

  setStatistics: (stats) => set({ statistics: stats }),

  setFeedbackList: (feedback, unreadCount) =>
    set({ feedbackList: feedback, unreadCount }),

  toggleSubmissionSelection: (submissionId) => {
    const selected = new Set(get().selectedSubmissions);
    if (selected.has(submissionId)) {
      selected.delete(submissionId);
    } else {
      selected.add(submissionId);
    }
    set({ selectedSubmissions: selected });
  },

  clearSubmissionSelection: () => set({ selectedSubmissions: new Set() }),

  selectAllSubmissions: (blank) => {
    const submissionIds = blank.submissions.map((s) => s.id);
    set({ selectedSubmissions: new Set(submissionIds) });
  },

  setLoadingSubmissions: (loading) => set({ isLoadingSubmissions: loading }),
  setLoadingBlank: (loading) => set({ isLoadingBlank: loading }),
  setLoadingStats: (loading) => set({ isLoadingStats: loading }),
  setLoadingFeedback: (loading) => set({ isLoadingFeedback: loading }),

  markFeedbackAsRead: (feedbackId) => {
    const feedbackList = get().feedbackList.map((f) =>
      f.id === feedbackId ? { ...f, is_read: true, read_at: new Date().toISOString() } : f
    );
    const unreadCount = feedbackList.filter((f) => !f.is_read).length;
    set({ feedbackList, unreadCount });
  },

  markAllFeedbackAsRead: () => {
    const feedbackList = get().feedbackList.map((f) => ({
      ...f,
      is_read: true,
      read_at: f.read_at || new Date().toISOString(),
    }));
    set({ feedbackList, unreadCount: 0 });
  },

  reset: () =>
    set({
      currentMadLib: null,
      currentBlank: null,
      selectedSubmissions: new Set(),
      statistics: null,
      feedbackList: [],
      unreadCount: 0,
      isLoadingSubmissions: false,
      isLoadingBlank: false,
      isLoadingStats: false,
      isLoadingFeedback: false,
    }),
}));

// Helper hooks
export const useCurrentMadLib = () => useReviewStore((state) => state.currentMadLib);
export const useCurrentBlank = () => useReviewStore((state) => state.currentBlank);
export const useSelectedSubmissions = () =>
  useReviewStore((state) => state.selectedSubmissions);
export const useStatistics = () => useReviewStore((state) => state.statistics);
export const useFeedbackList = () => useReviewStore((state) => state.feedbackList);
export const useUnreadCount = () => useReviewStore((state) => state.unreadCount);
export const useReviewLoading = () =>
  useReviewStore((state) => ({
    submissions: state.isLoadingSubmissions,
    blank: state.isLoadingBlank,
    stats: state.isLoadingStats,
    feedback: state.isLoadingFeedback,
  }));
