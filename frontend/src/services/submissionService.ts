/**
 * Submission Review Service
 * API service for reviewing and selecting word submissions
 */
import { api } from './api';
import {
  MadLibSubmissionsResponse,
  BlankSubmissionsResponse,
  SelectFinalWordRequest,
  SelectFinalWordResponse,
  ClearSelectionResponse,
  CombineSubmissionsRequest,
  CombineSubmissionsResponse,
  SubmissionStatistics,
} from '../../../shared/types';

/**
 * Submission Service
 */
export const submissionService = {
  /**
   * Get all submissions for a mad lib
   */
  getMadLibSubmissions: async (madlibId: string): Promise<MadLibSubmissionsResponse> => {
    return api.get<MadLibSubmissionsResponse>(`/madlibs/${madlibId}/submissions`);
  },

  /**
   * Get detailed submissions for a specific blank
   */
  getBlankSubmissions: async (blankId: string): Promise<BlankSubmissionsResponse> => {
    return api.get<BlankSubmissionsResponse>(`/blanks/${blankId}/submissions`);
  },

  /**
   * Select final word for a blank
   */
  selectFinalWord: async (
    blankId: string,
    submissionId: string
  ): Promise<SelectFinalWordResponse> => {
    const request: SelectFinalWordRequest = { submission_id: submissionId };
    return api.post<SelectFinalWordResponse>(`/blanks/${blankId}/select`, request);
  },

  /**
   * Clear final selection for a blank
   */
  clearFinalSelection: async (blankId: string): Promise<ClearSelectionResponse> => {
    return api.delete<ClearSelectionResponse>(`/blanks/${blankId}/select`);
  },

  /**
   * Combine multiple submissions into one creative word
   */
  combineSubmissions: async (
    blankId: string,
    submissionIds: string[]
  ): Promise<CombineSubmissionsResponse> => {
    const request: CombineSubmissionsRequest = { submission_ids: submissionIds };
    return api.post<CombineSubmissionsResponse>(`/blanks/${blankId}/combine`, request);
  },

  /**
   * Get submission statistics for a mad lib
   */
  getStatistics: async (madlibId: string): Promise<SubmissionStatistics> => {
    return api.get<SubmissionStatistics>(`/madlibs/${madlibId}/statistics`);
  },
};

/**
 * Helper function to check if submissions can be combined
 */
export function canCombineSubmissions(submissionIds: string[]): boolean {
  return submissionIds.length >= 2 && submissionIds.length <= 4;
}

/**
 * Helper function to check if a blank is complete
 */
export function isBlankComplete(blank: BlankSubmissionsResponse): boolean {
  return blank.has_final_selection;
}

/**
 * Helper function to get completion percentage
 */
export function getCompletionPercentage(stats: SubmissionStatistics): number {
  return stats.completion_percentage;
}

/**
 * Helper function to check if all blanks are complete
 */
export function isMadLibComplete(stats: SubmissionStatistics): boolean {
  return stats.blanks_with_selections === stats.total_blanks && stats.total_blanks > 0;
}
