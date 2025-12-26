/**
 * Learning Session Types
 * TypeScript types for Libber learning sessions
 */

import { SessionStatus } from './enums';

/**
 * Complete learning session entity
 */
export interface LearningSession {
  id: string;
  madLibId: string;
  libberId: string;
  sessionNumber: number;
  blankIds: string[];
  status: SessionStatus;
  startedAt?: string;
  completedAt?: string;
  feedbackShown: boolean;
  performanceScore?: number;
  createdAt: string;
  updatedAt: string;
}

/**
 * Session list item (minimal info)
 */
export interface SessionListItem {
  id: string;
  madLibId: string;
  sessionNumber: number;
  status: SessionStatus;
  startedAt?: string;
  completedAt?: string;
  performanceScore?: number;
}

/**
 * Session list response
 */
export interface SessionListResponse {
  items: SessionListItem[];
  total: number;
}

/**
 * Session progress summary
 */
export interface SessionSummary {
  sessionId: string;
  status: SessionStatus;
  sessionNumber: number;
  activities: {
    total: number;
    completed: number;
    progressPct: number;
  };
  submissions: {
    needed: number;
    submitted: number;
    approved: number;
    progressPct: number;
  };
  readyForCompletion: boolean;
  completionReason: string;
  performanceScore?: number;
  feedbackShown: boolean;
}

/**
 * Request to complete a session
 */
export interface SessionCompleteRequest {
  force?: boolean;
}

/**
 * Response after completing a session
 */
export interface SessionCompleteResponse {
  session: LearningSession;
  performanceScore: number;
  feedbackMessage: string;
}

/**
 * Helper to check if session is in progress
 */
export function isSessionInProgress(session: LearningSession): boolean {
  return session.status === SessionStatus.IN_PROGRESS;
}

/**
 * Helper to check if session is completed
 */
export function isSessionCompleted(session: LearningSession): boolean {
  return session.status === SessionStatus.COMPLETED;
}

/**
 * Helper to get session progress percentage
 */
export function getSessionProgressPercentage(summary: SessionSummary): number {
  // Average of activities and submissions progress
  const activityProgress = summary.activities.progressPct;
  const submissionProgress = summary.submissions.progressPct;
  return Math.round((activityProgress + submissionProgress) / 2);
}

/**
 * Helper to get performance score color
 */
export function getPerformanceScoreColor(score: number): string {
  if (score >= 90) return 'green';
  if (score >= 75) return 'blue';
  if (score >= 60) return 'yellow';
  return 'red';
}

/**
 * Helper to get performance score label
 */
export function getPerformanceScoreLabel(score: number): string {
  if (score >= 90) return 'Outstanding';
  if (score >= 75) return 'Great';
  if (score >= 60) return 'Good';
  if (score >= 40) return 'Fair';
  return 'Needs Practice';
}
