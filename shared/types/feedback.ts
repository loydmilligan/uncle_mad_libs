/**
 * Feedback and submission review types
 */

// Enums
export enum EncouragementType {
  PRAISE = 'praise',
  SUGGESTION = 'suggestion',
  QUESTION = 'question',
  GENERAL = 'general',
}

// Feedback message types
export interface FeedbackMessage {
  id: string;
  uncle_mat_id: string;
  libber_id: string;
  submission_id: string;
  encouragement_type: EncouragementType;
  message: string;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
  updated_at: string;
  uncle_mat?: UncleMat;
  submission?: SubmissionInfo;
}

export interface UncleMat {
  id: string;
  display_name: string;
  avatar_url: string | null;
}

export interface SubmissionInfo {
  id: string;
  word: string;
  blank_type: string;
  submitted_at: string | null;
}

// Feedback requests/responses
export interface FeedbackMessageCreate {
  submission_id: string;
  encouragement_type: EncouragementType;
  message: string;
}

export interface FeedbackListResponse {
  feedback: FeedbackMessage[];
  total: number;
  unread_count: number;
}

export interface FeedbackMarkReadResponse {
  marked_count: number;
  message: string;
}

// Selection types
export interface SelectFinalWordRequest {
  submission_id: string;
}

export interface SelectFinalWordResponse {
  submission_id: string;
  word: string;
  blank_id: string;
  message: string;
}

export interface ClearSelectionResponse {
  blank_id: string;
  message: string;
}

// Combination types
export interface CombineSubmissionsRequest {
  submission_ids: string[];
}

export interface CombineSubmissionsResponse {
  submission_id: string;
  combined_word: string;
  original_words: string[];
  blank_id: string;
  message: string;
}

// Review types
export interface VideoInfo {
  id: string;
  status: string;
  cdn_url: string | null;
  duration_seconds: number | null;
  progress: number | null;
}

export interface SubmissionReview {
  id: string;
  word: string;
  libber_id: string;
  libber_name: string;
  input_method: string;
  submitted_at: string | null;
  is_final_selection: boolean;
  moderation_status: string;
  videos: VideoInfo[];
}

export interface BlankReview {
  blank_id: string;
  position: number;
  blank_type: string;
  context: string;
  reference_word: string | null;
  submissions: SubmissionReview[];
  submission_count: number;
  has_final_selection: boolean;
}

export interface MadLibSubmissionsResponse {
  madlib_id: string;
  blanks: BlankReview[];
  total_blanks: number;
  total_submissions: number;
}

// Detailed submission types
export interface LibberDetail {
  id: string;
  display_name: string;
  age: number | null;
}

export interface SessionDetail {
  id: string;
  completed_at: string | null;
  performance_score: number | null;
}

export interface SubmissionDetail {
  id: string;
  word: string;
  libber: LibberDetail;
  session: SessionDetail;
  input_method: string;
  transcription_confidence: number | null;
  submitted_at: string | null;
  is_final_selection: boolean;
  video: VideoInfo | null;
}

export interface BlankDetail {
  id: string;
  position: number;
  blank_type: string;
  context: string;
  reference_word: string | null;
  educational_note: string | null;
}

export interface MadLibInfo {
  id: string;
  title: string;
}

export interface BlankSubmissionsResponse {
  blank: BlankDetail;
  madlib: MadLibInfo;
  submissions: SubmissionDetail[];
  total_submissions: number;
  has_final_selection: boolean;
}

// Statistics
export interface SubmissionStatistics {
  total_blanks: number;
  blanks_with_submissions: number;
  blanks_with_selections: number;
  total_submissions: number;
  unique_libbers: number;
  completion_percentage: number;
}

// Helper functions
export function getEncouragementIcon(type: EncouragementType): string {
  const icons = {
    [EncouragementType.PRAISE]: '⭐',
    [EncouragementType.SUGGESTION]: '💡',
    [EncouragementType.QUESTION]: '❓',
    [EncouragementType.GENERAL]: '💬',
  };
  return icons[type] || '💬';
}

export function getEncouragementColor(type: EncouragementType): string {
  const colors = {
    [EncouragementType.PRAISE]: 'green',
    [EncouragementType.SUGGESTION]: 'blue',
    [EncouragementType.QUESTION]: 'purple',
    [EncouragementType.GENERAL]: 'gray',
  };
  return colors[type] || 'gray';
}

export function getEncouragementLabel(type: EncouragementType): string {
  const labels = {
    [EncouragementType.PRAISE]: 'Praise',
    [EncouragementType.SUGGESTION]: 'Suggestion',
    [EncouragementType.QUESTION]: 'Question',
    [EncouragementType.GENERAL]: 'General',
  };
  return labels[type] || 'General';
}

export function formatFeedbackDate(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins} min${diffMins > 1 ? 's' : ''} ago`;
  if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
  if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;

  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
  });
}
