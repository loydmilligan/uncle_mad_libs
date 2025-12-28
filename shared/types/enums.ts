/**
 * Enum Type Definitions
 * Shared enums across frontend and backend
 */

/**
 * User roles
 */
export enum UserRole {
  UNCLE_MAT = 'uncle_mat',
  LIBBER = 'libber',
}

/**
 * Group member status
 */
export enum GroupMemberStatus {
  PENDING = 'pending',
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  REMOVED = 'removed',
}

/**
 * Story type
 */
export enum StoryType {
  FAIRY_TALE = 'fairy_tale',
  MORAL_STORY = 'moral_story',
  SHORT_STORY = 'short_story',
}

/**
 * Story status
 */
export enum StoryStatus {
  DRAFT = 'draft',
  FINALIZED = 'finalized',
  MADLIBIZED = 'madlibized',
  COMPLETED = 'completed',
}

/**
 * Blank types for mad libs
 */
export enum BlankType {
  // Traditional parts of speech
  NOUN = 'noun',
  PROPER_NOUN = 'proper_noun',
  VERB = 'verb',
  ADJECTIVE = 'adjective',
  ADVERB = 'adverb',
  INTERJECTION = 'interjection',
  INTERROGATIVE = 'interrogative',

  // Relational word concepts (reference other words)
  HOMOPHONE = 'homophone',
  SYNONYM = 'synonym',
  ANTONYM = 'antonym',
  RHYME = 'rhyme',
}

/**
 * Mad lib status
 */
export enum MadLibStatus {
  DRAFT = 'draft',
  SUBMITTED = 'submitted',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
}

/**
 * Blank status
 */
export enum BlankStatus {
  PENDING = 'pending',
  IN_SESSION = 'in_session',
  SUBMITTED = 'submitted',
  FINALIZED = 'finalized',
}

/**
 * Session status
 */
export enum SessionStatus {
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  ABANDONED = 'abandoned',
}

/**
 * Submission status
 */
export enum SubmissionStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
  FLAGGED = 'flagged',
}

/**
 * Video clip status
 */
export enum VideoClipStatus {
  GENERATING = 'generating',
  READY = 'ready',
  FAILED = 'failed',
}

/**
 * Story book status
 */
export enum StoryBookStatus {
  ASSEMBLING = 'assembling',
  READY = 'ready',
  PUBLISHED = 'published',
  ARCHIVED = 'archived',
}

/**
 * Moderation flag type
 */
export enum ModerationFlagType {
  INAPPROPRIATE_LANGUAGE = 'inappropriate_language',
  SPAM = 'spam',
  OFFENSIVE_CONTENT = 'offensive_content',
  PERSONAL_INFO = 'personal_info',
  COPYRIGHT = 'copyright',
  OTHER = 'other',
}

/**
 * Notification type
 */
export enum NotificationType {
  NEW_BLANKS = 'new_blanks',
  VIDEO_READY = 'video_ready',
  STORY_COMPLETE = 'story_complete',
  FEEDBACK_RECEIVED = 'feedback_received',
  SESSION_REMINDER = 'session_reminder',
}

/**
 * Notification channel
 */
export enum NotificationChannel {
  PUSH = 'push',
  EMAIL = 'email',
  IN_APP = 'in_app',
}

/**
 * Related entity type for notifications
 */
export enum RelatedEntityType {
  MAD_LIB = 'mad_lib',
  VIDEO = 'video',
  STORY_BOOK = 'story_book',
  FEEDBACK_MESSAGE = 'feedback_message',
  LEARNING_SESSION = 'learning_session',
}

/**
 * Achievement type
 */
export enum AchievementType {
  // Libber achievements
  FIRST_SESSION = 'first_session',
  SESSIONS_MILESTONE = 'sessions_milestone',
  WORDS_LEARNED = 'words_learned',
  PERFECT_SESSION = 'perfect_session',
  STREAK = 'streak',

  // Uncle Mat achievements
  FIRST_STORY = 'first_story',
  STORIES_MILESTONE = 'stories_milestone',
  POPULAR_STORY = 'popular_story',
  CREATIVE_BLANKS = 'creative_blanks',
}

/**
 * Media type
 */
export enum MediaType {
  IMAGE = 'image',
  AUDIO = 'audio',
  VIDEO = 'video',
}

/**
 * Story difficulty
 */
export enum StoryDifficulty {
  EASY = 'easy',
  MEDIUM = 'medium',
  HARD = 'hard',
}

/**
 * Content safety level
 */
export enum ContentSafetyLevel {
  SAFE = 'safe',
  SENSITIVE = 'sensitive',
  UNSAFE = 'unsafe',
}

/**
 * AI model provider
 */
export enum AIModelProvider {
  ANTHROPIC = 'anthropic',
  OPENAI = 'openai',
  DEEPGRAM = 'deepgram',
  ELEVENLABS = 'elevenlabs',
  RUNWAY = 'runway',
}

/**
 * Error codes
 */
export enum ErrorCode {
  // Authentication errors
  INVALID_CREDENTIALS = 'INVALID_CREDENTIALS',
  TOKEN_EXPIRED = 'TOKEN_EXPIRED',
  UNAUTHORIZED = 'UNAUTHORIZED',
  FORBIDDEN = 'FORBIDDEN',

  // Validation errors
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  INVALID_INPUT = 'INVALID_INPUT',
  MISSING_FIELD = 'MISSING_FIELD',

  // Resource errors
  NOT_FOUND = 'NOT_FOUND',
  DUPLICATE_ENTRY = 'DUPLICATE_ENTRY',
  RESOURCE_CONFLICT = 'RESOURCE_CONFLICT',

  // Database errors
  DATABASE_ERROR = 'DATABASE_ERROR',
  INTEGRITY_ERROR = 'INTEGRITY_ERROR',

  // External service errors
  AI_SERVICE_ERROR = 'AI_SERVICE_ERROR',
  STORAGE_ERROR = 'STORAGE_ERROR',
  RATE_LIMIT_EXCEEDED = 'RATE_LIMIT_EXCEEDED',

  // Internal errors
  INTERNAL_SERVER_ERROR = 'INTERNAL_SERVER_ERROR',
  SERVICE_UNAVAILABLE = 'SERVICE_UNAVAILABLE',
}

/**
 * Type guards for enums
 */
export const isUserRole = (value: any): value is UserRole => {
  return Object.values(UserRole).includes(value);
};

export const isBlankType = (value: any): value is BlankType => {
  return Object.values(BlankType).includes(value);
};

export const isStoryStatus = (value: any): value is StoryStatus => {
  return Object.values(StoryStatus).includes(value);
};

export const isMadLibStatus = (value: any): value is MadLibStatus => {
  return Object.values(MadLibStatus).includes(value);
};

export const isSessionStatus = (value: any): value is SessionStatus => {
  return Object.values(SessionStatus).includes(value);
};

/**
 * Display labels for enums
 */
export const BlankTypeLabels: Record<BlankType, string> = {
  [BlankType.NOUN]: 'Noun',
  [BlankType.PROPER_NOUN]: 'Proper Noun',
  [BlankType.VERB]: 'Verb',
  [BlankType.ADJECTIVE]: 'Adjective',
  [BlankType.ADVERB]: 'Adverb',
  [BlankType.INTERJECTION]: 'Interjection',
  [BlankType.INTERROGATIVE]: 'Interrogative',
  [BlankType.HOMOPHONE]: 'Homophone',
  [BlankType.SYNONYM]: 'Synonym',
  [BlankType.ANTONYM]: 'Antonym',
  [BlankType.RHYME]: 'Rhyme',
};

export const UserRoleLabels: Record<UserRole, string> = {
  [UserRole.UNCLE_MAT]: 'Uncle Mat',
  [UserRole.LIBBER]: 'Libber',
};

export const StoryStatusLabels: Record<StoryStatus, string> = {
  [StoryStatus.DRAFT]: 'Draft',
  [StoryStatus.FINALIZED]: 'Ready to Madlibize',
  [StoryStatus.MADLIBIZED]: 'Madlibized',
  [StoryStatus.COMPLETED]: 'Completed',
};
