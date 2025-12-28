/**
 * Story Type Definitions
 * Shared types for Story entities across frontend and backend
 */

import { StoryType, StoryStatus } from './enums';

/**
 * Character in a story
 */
export interface Character {
  name: string;
  role: 'main' | 'antagonist' | 'supporting';
  description: string;
}

/**
 * Story setting
 */
export interface Setting {
  time: string;
  place: string;
  atmosphere: string;
}

/**
 * Story plot structure
 */
export interface Plot {
  beginning: string;
  middle: string;
  end: string;
}

/**
 * Complete story elements
 */
export interface StoryElements {
  characters: Character[];
  setting: Setting;
  plot: Plot;
  moral: string;
  style: string;
  themes: string[];
}

/**
 * Base Story interface
 */
export interface Story {
  id: string;
  groupId?: string;
  createdBy: string;
  title: string;
  storyType: StoryType;
  storyText: string;
  storyElements: StoryElements;
  status: StoryStatus;
  finalizedAt?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Story creation request
 */
export interface StoryCreateRequest {
  groupId?: string;
  title: string;
  storyType: StoryType;
  storyText: string;
  storyElements?: StoryElements;
}

/**
 * Story update request
 */
export interface StoryUpdateRequest {
  groupId?: string;
  title?: string;
  storyText?: string;
  storyElements?: StoryElements;
}

/**
 * Story list item (summary)
 */
export interface StoryListItem {
  id: string;
  title: string;
  storyType: StoryType;
  storyText: string;
  status: StoryStatus;
  groupId?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Story list response with pagination
 */
export interface StoryListResponse {
  items: StoryListItem[];
  total: number;
  page: number;
  perPage: number;
}

/**
 * Story generation request
 */
export interface StoryGenerateRequest {
  storyType: StoryType;
  requirements: Record<string, any>;
  sessionId?: string;
}

/**
 * Chat message
 */
export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

/**
 * Chat message request
 */
export interface ChatMessageRequest {
  message: string;
  sessionId?: string;
  storyType: StoryType;
  groupId?: string;  // Optional - backend will use user's first group if not provided
}

/**
 * Chat message response
 */
export interface ChatMessageResponse {
  message: string;
  sessionId: string;
  metadata?: {
    story_text?: string;
    story_elements?: any;
    ready_for_review?: boolean;
  };
}

/**
 * Chat history response
 */
export interface ChatHistoryResponse {
  sessionId: string;
  messages: ChatMessage[];
  storyType: string;
  createdAt: string;
}

/**
 * Story filters for listing/searching
 */
export interface StoryFilters {
  groupId?: string;
  status?: StoryStatus;
  storyType?: StoryType;
  search?: string;
  page?: number;
  perPage?: number;
}

/**
 * Story validation error
 */
export interface StoryValidationError {
  field: string;
  message: string;
}

/**
 * Story with validation status
 */
export interface StoryWithValidation extends Story {
  isValid: boolean;
  validationErrors: StoryValidationError[];
}
