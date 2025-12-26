/**
 * Learning Activity Types
 * TypeScript types for educational activities in learning sessions
 */

import { BlankType } from './enums';

/**
 * Activity types
 */
export enum ActivityType {
  DEFINITION = 'definition',
  EXAMPLES = 'examples',
  MINI_GAME = 'mini_game',
  RELATIONAL_CHALLENGE = 'relational_challenge',
}

/**
 * Activity completion status
 */
export enum ActivityCompletionStatus {
  PENDING = 'pending',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  SKIPPED = 'skipped',
}

/**
 * Learning activity entity
 */
export interface LearningActivity {
  id: string;
  sessionId: string;
  blankId: string;
  activityType: ActivityType;
  blankType: BlankType;
  activityData: Record<string, any>;
  startedAt: string;
  completedAt?: string;
  completionStatus: ActivityCompletionStatus;
  performanceData: ActivityPerformanceData;
  createdAt: string;
  updatedAt: string;
}

/**
 * Activity list item (minimal info)
 */
export interface ActivityListItem {
  id: string;
  activityType: ActivityType;
  blankType: BlankType;
  completionStatus: ActivityCompletionStatus;
  startedAt: string;
  completedAt?: string;
}

/**
 * Activity list response
 */
export interface ActivityListResponse {
  items: ActivityListItem[];
  total: number;
}

/**
 * Activity performance data
 */
export interface ActivityPerformanceData {
  attempts?: number;
  correctAnswers?: number;
  totalQuestions?: number;
  timeSeconds?: number;
  skipped?: boolean;
}

/**
 * Request to start an activity
 */
export interface ActivityStartRequest {
  // No data needed - just mark as started
}

/**
 * Request to complete an activity
 */
export interface ActivityCompleteRequest {
  attempts?: number;
  correctAnswers?: number;
  totalQuestions?: number;
  timeSeconds?: number;
  skipped?: boolean;
}

/**
 * Response after starting an activity
 */
export interface ActivityStartResponse {
  activity: LearningActivity;
  message: string;
}

/**
 * Response after completing an activity
 */
export interface ActivityCompleteResponse {
  activity: LearningActivity;
  performanceScore?: number;
  feedbackMessage: string;
}

/**
 * Definition activity data
 */
export interface DefinitionActivityData {
  definition: string;
  blankType: BlankType;
  examples: string[];
}

/**
 * Examples activity data
 */
export interface ExamplesActivityData {
  examples: string[];
  blankType: BlankType;
  userPrompt: string;
}

/**
 * Mini game activity data
 */
export interface MiniGameActivityData {
  gameType: string;
  instructions: string;
  questions: Array<{
    question: string;
    options: string[];
    correctAnswer: string;
  }>;
}

/**
 * Relational challenge activity data
 */
export interface RelationalChallengeActivityData {
  referenceWord: string;
  relationshipType: BlankType;
  challenge: string;
  hints: string[];
}

/**
 * Helper to check if activity is relational
 */
export function isRelationalActivity(activity: LearningActivity): boolean {
  return activity.activityType === ActivityType.RELATIONAL_CHALLENGE;
}

/**
 * Helper to check if activity is completed
 */
export function isActivityCompleted(activity: LearningActivity): boolean {
  return (
    activity.completionStatus === ActivityCompletionStatus.COMPLETED ||
    activity.completionStatus === ActivityCompletionStatus.SKIPPED
  );
}

/**
 * Helper to calculate activity score
 */
export function calculateActivityScore(perfData: ActivityPerformanceData): number {
  if (!perfData.totalQuestions || perfData.totalQuestions === 0) {
    return 0;
  }

  const correctAnswers = perfData.correctAnswers || 0;
  const totalQuestions = perfData.totalQuestions;

  return Math.round((correctAnswers / totalQuestions) * 100);
}

/**
 * Get activity type display name
 */
export function getActivityTypeDisplayName(activityType: ActivityType): string {
  const names: Record<ActivityType, string> = {
    [ActivityType.DEFINITION]: 'Learn Definition',
    [ActivityType.EXAMPLES]: 'See Examples',
    [ActivityType.MINI_GAME]: 'Mini Game',
    [ActivityType.RELATIONAL_CHALLENGE]: 'Word Challenge',
  };
  return names[activityType] || activityType;
}

/**
 * Get activity icon
 */
export function getActivityIcon(activityType: ActivityType): string {
  const icons: Record<ActivityType, string> = {
    [ActivityType.DEFINITION]: '📚',
    [ActivityType.EXAMPLES]: '💡',
    [ActivityType.MINI_GAME]: '🎮',
    [ActivityType.RELATIONAL_CHALLENGE]: '🎯',
  };
  return icons[activityType] || '📝';
}
