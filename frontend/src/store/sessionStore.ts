/**
 * Learning Session Store
 * Manages learning session state using Zustand
 */
import { create } from 'zustand';
import {
  LearningSession,
  SessionSummary,
  LearningActivity,
  WordSubmission,
} from '../../../shared/types';

export interface SessionState {
  // Current session data
  currentSession: LearningSession | null;
  sessionSummary: SessionSummary | null;
  activities: LearningActivity[];
  submissions: WordSubmission[];

  // Current activity in progress
  currentActivity: LearningActivity | null;

  // UI state
  isLoadingSession: boolean;
  isLoadingActivities: boolean;
  isLoadingSubmissions: boolean;
  isSubmitting: boolean;
  isTranscribing: boolean;

  // Error state
  error: string | null;

  // Actions - Session
  setCurrentSession: (session: LearningSession | null) => void;
  setSessionSummary: (summary: SessionSummary | null) => void;
  updateSessionField: (field: keyof LearningSession, value: any) => void;

  // Actions - Activities
  setActivities: (activities: LearningActivity[]) => void;
  setCurrentActivity: (activity: LearningActivity | null) => void;
  updateActivity: (activityId: string, updates: Partial<LearningActivity>) => void;
  completeCurrentActivity: (performanceData: any) => void;

  // Actions - Submissions
  setSubmissions: (submissions: WordSubmission[]) => void;
  addSubmission: (submission: WordSubmission) => void;
  updateSubmission: (submissionId: string, updates: Partial<WordSubmission>) => void;

  // Actions - Loading states
  setLoadingSession: (loading: boolean) => void;
  setLoadingActivities: (loading: boolean) => void;
  setLoadingSubmissions: (loading: boolean) => void;
  setSubmitting: (submitting: boolean) => void;
  setTranscribing: (transcribing: boolean) => void;

  // Actions - Error
  setError: (error: string | null) => void;

  // Actions - Reset
  reset: () => void;
}

export const useSessionStore = create<SessionState>((set) => ({
  // Initial state
  currentSession: null,
  sessionSummary: null,
  activities: [],
  submissions: [],
  currentActivity: null,
  isLoadingSession: false,
  isLoadingActivities: false,
  isLoadingSubmissions: false,
  isSubmitting: false,
  isTranscribing: false,
  error: null,

  // Session actions
  setCurrentSession: (session) => set({ currentSession: session }),

  setSessionSummary: (summary) => set({ sessionSummary: summary }),

  updateSessionField: (field, value) =>
    set((state) => ({
      currentSession: state.currentSession
        ? { ...state.currentSession, [field]: value }
        : null,
    })),

  // Activity actions
  setActivities: (activities) => set({ activities }),

  setCurrentActivity: (activity) => set({ currentActivity: activity }),

  updateActivity: (activityId, updates) =>
    set((state) => ({
      activities: state.activities.map((activity) =>
        activity.id === activityId ? { ...activity, ...updates } : activity
      ),
      currentActivity:
        state.currentActivity?.id === activityId
          ? { ...state.currentActivity, ...updates }
          : state.currentActivity,
    })),

  completeCurrentActivity: (performanceData) =>
    set((state) => {
      if (!state.currentActivity) return state;

      const updatedActivity: LearningActivity = {
        ...state.currentActivity,
        completionStatus: performanceData.skipped ? 'skipped' : 'completed',
        completedAt: new Date().toISOString(),
        performanceData,
      };

      return {
        activities: state.activities.map((activity) =>
          activity.id === updatedActivity.id ? updatedActivity : activity
        ),
        currentActivity: null,
      };
    }),

  // Submission actions
  setSubmissions: (submissions) => set({ submissions }),

  addSubmission: (submission) =>
    set((state) => ({
      submissions: [...state.submissions, submission],
    })),

  updateSubmission: (submissionId, updates) =>
    set((state) => ({
      submissions: state.submissions.map((submission) =>
        submission.id === submissionId ? { ...submission, ...updates } : submission
      ),
    })),

  // Loading state actions
  setLoadingSession: (loading) => set({ isLoadingSession: loading }),
  setLoadingActivities: (loading) => set({ isLoadingActivities: loading }),
  setLoadingSubmissions: (loading) => set({ isLoadingSubmissions: loading }),
  setSubmitting: (submitting) => set({ isSubmitting: submitting }),
  setTranscribing: (transcribing) => set({ isTranscribing: transcribing }),

  // Error action
  setError: (error) => set({ error }),

  // Reset
  reset: () =>
    set({
      currentSession: null,
      sessionSummary: null,
      activities: [],
      submissions: [],
      currentActivity: null,
      isLoadingSession: false,
      isLoadingActivities: false,
      isLoadingSubmissions: false,
      isSubmitting: false,
      isTranscribing: false,
      error: null,
    }),
}));
