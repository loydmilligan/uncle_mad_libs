/**
 * Word Submission Types
 * TypeScript types for Libber word submissions
 */

import { SubmissionStatus } from './enums';

/**
 * Input method for word submission
 */
export enum InputMethod {
  TEXT = 'text',
  VOICE = 'voice',
}

/**
 * Moderation status
 */
export enum ModerationStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  FLAGGED = 'flagged',
  REJECTED = 'rejected',
}

/**
 * Word submission entity
 */
export interface WordSubmission {
  id: string;
  blankId: string;
  sessionId: string;
  libberId: string;
  word: string;
  inputMethod: InputMethod;
  transcriptionConfidence?: number;
  moderationStatus: ModerationStatus;
  moderationFlags: string[];
  videoId?: string;
  isFinalSelection: boolean;
  submittedAt: string;
  reviewedAt?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Submission list item (minimal info)
 */
export interface SubmissionListItem {
  id: string;
  blankId: string;
  word: string;
  inputMethod: InputMethod;
  moderationStatus: ModerationStatus;
  isFinalSelection: boolean;
  submittedAt: string;
}

/**
 * Submission list response
 */
export interface SubmissionListResponse {
  items: SubmissionListItem[];
  total: number;
}

/**
 * Request to submit a word via text
 */
export interface SubmissionTextCreate {
  blankId: string;
  word: string;
}

/**
 * Request to submit a word via voice
 */
export interface SubmissionVoiceCreate {
  blankId: string;
  audioData: Blob;
}

/**
 * Response after text submission
 */
export interface SubmissionTextResponse {
  submission: WordSubmission;
  message: string;
}

/**
 * Response after voice submission
 */
export interface SubmissionVoiceResponse {
  submission: WordSubmission;
  transcription: string;
  confidence: number;
  message: string;
}

/**
 * Submission validation result
 */
export interface SubmissionValidationResult {
  isValid: boolean;
  feedbackMessage: string;
  suggestions: string[];
}

/**
 * Request to approve a submission (Uncle Mat)
 */
export interface SubmissionApproveRequest {
  // No data needed
}

/**
 * Request to reject a submission (Uncle Mat)
 */
export interface SubmissionRejectRequest {
  flags: string[];
}

/**
 * Request to select a submission as final (Uncle Mat)
 */
export interface SubmissionSelectFinalRequest {
  // No data needed
}

/**
 * Moderation response
 */
export interface SubmissionModerationResponse {
  submission: WordSubmission;
  isAppropriate: boolean;
  flags: string[];
  message: string;
}

/**
 * Helper to check if submission is approved
 */
export function isSubmissionApproved(submission: WordSubmission): boolean {
  return submission.moderationStatus === ModerationStatus.APPROVED;
}

/**
 * Helper to check if submission is pending
 */
export function isSubmissionPending(submission: WordSubmission): boolean {
  return submission.moderationStatus === ModerationStatus.PENDING;
}

/**
 * Helper to check if submission is flagged
 */
export function isSubmissionFlagged(submission: WordSubmission): boolean {
  return submission.moderationStatus === ModerationStatus.FLAGGED;
}

/**
 * Helper to check if submission is rejected
 */
export function isSubmissionRejected(submission: WordSubmission): boolean {
  return submission.moderationStatus === ModerationStatus.REJECTED;
}

/**
 * Helper to check if submission was via voice
 */
export function isVoiceSubmission(submission: WordSubmission): boolean {
  return submission.inputMethod === InputMethod.VOICE;
}

/**
 * Helper to get moderation status color
 */
export function getModerationStatusColor(status: ModerationStatus): string {
  const colors: Record<ModerationStatus, string> = {
    [ModerationStatus.PENDING]: 'yellow',
    [ModerationStatus.APPROVED]: 'green',
    [ModerationStatus.FLAGGED]: 'orange',
    [ModerationStatus.REJECTED]: 'red',
  };
  return colors[status] || 'gray';
}

/**
 * Helper to get moderation status label
 */
export function getModerationStatusLabel(status: ModerationStatus): string {
  const labels: Record<ModerationStatus, string> = {
    [ModerationStatus.PENDING]: 'Reviewing',
    [ModerationStatus.APPROVED]: 'Approved',
    [ModerationStatus.FLAGGED]: 'Needs Review',
    [ModerationStatus.REJECTED]: 'Not Allowed',
  };
  return labels[status] || status;
}

/**
 * Helper to get input method icon
 */
export function getInputMethodIcon(method: InputMethod): string {
  const icons: Record<InputMethod, string> = {
    [InputMethod.TEXT]: '⌨️',
    [InputMethod.VOICE]: '🎤',
  };
  return icons[method] || '📝';
}

/**
 * Helper to get transcription confidence color
 */
export function getTranscriptionConfidenceColor(confidence?: number): string {
  if (!confidence) return 'gray';
  if (confidence >= 0.9) return 'green';
  if (confidence >= 0.7) return 'blue';
  if (confidence >= 0.5) return 'yellow';
  return 'red';
}
