/**
 * Learning Session Service
 * API service for learning sessions, activities, and word submissions
 */
import { api } from './api';
import {
  LearningSession,
  SessionSummary,
  SessionCompleteRequest,
  SessionCompleteResponse,
  LearningActivity,
  ActivityListResponse,
  ActivityCompleteRequest,
  ActivityCompleteResponse,
  WordSubmission,
  SubmissionTextCreate,
  SubmissionTextResponse,
  SubmissionVoiceResponse,
} from '../../../shared/types';

/**
 * Session Service
 */
export const sessionService = {
  /**
   * Get the next pending session for the current Libber
   */
  getNextSession: async (madLibId?: string): Promise<LearningSession | null> => {
    const params = madLibId ? { mad_lib_id: madLibId } : undefined;
    return api.get<LearningSession | null>('/libbers/sessions/next', params);
  },

  /**
   * Get detailed session information with progress summary
   */
  getSessionDetails: async (sessionId: string): Promise<SessionSummary> => {
    return api.get<SessionSummary>(`/sessions/${sessionId}`);
  },

  /**
   * Complete a learning session
   */
  completeSession: async (
    sessionId: string,
    request: SessionCompleteRequest = {}
  ): Promise<SessionCompleteResponse> => {
    return api.post<SessionCompleteResponse>(`/sessions/${sessionId}/complete`, request);
  },

  /**
   * Get all activities for a session
   */
  getActivities: async (sessionId: string): Promise<ActivityListResponse> => {
    return api.get<ActivityListResponse>(`/sessions/${sessionId}/activities`);
  },

  /**
   * Start an activity
   */
  startActivity: async (activityId: string): Promise<LearningActivity> => {
    return api.post<LearningActivity>(`/activities/${activityId}/start`, {});
  },

  /**
   * Complete an activity
   */
  completeActivity: async (
    activityId: string,
    performanceData: ActivityCompleteRequest
  ): Promise<ActivityCompleteResponse> => {
    return api.post<ActivityCompleteResponse>(`/activities/${activityId}/complete`, performanceData);
  },

  /**
   * Skip an activity
   */
  skipActivity: async (activityId: string): Promise<LearningActivity> => {
    return api.post<LearningActivity>(`/activities/${activityId}/skip`, {});
  },

  /**
   * Submit a word via text input
   */
  submitWordText: async (
    sessionId: string,
    submission: SubmissionTextCreate
  ): Promise<SubmissionTextResponse> => {
    return api.post<SubmissionTextResponse>(`/sessions/${sessionId}/submit`, submission);
  },

  /**
   * Submit a word via voice input
   */
  submitWordVoice: async (
    sessionId: string,
    blankId: string,
    audioBlob: Blob
  ): Promise<SubmissionVoiceResponse> => {
    const formData = new FormData();
    formData.append('audio', audioBlob, 'recording.wav');
    formData.append('blank_id', blankId);

    const response = await api.post<SubmissionVoiceResponse>(
      `/sessions/${sessionId}/submit/voice`,
      formData
    );

    return response;
  },

  /**
   * Get submissions for a session
   */
  getSubmissions: async (sessionId: string): Promise<WordSubmission[]> => {
    const response = await api.get<{ items: WordSubmission[] }>(
      `/sessions/${sessionId}/submissions`
    );
    return response.items;
  },

  /**
   * Validate a word submission
   */
  validateSubmission: async (
    submissionId: string
  ): Promise<{ isValid: boolean; feedbackMessage: string; suggestions: string[] }> => {
    return api.post(`/submissions/${submissionId}/validate`, {});
  },
};

export default sessionService;
