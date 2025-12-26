/**
 * MadLib Types
 * TypeScript types for mad libs and story madlibization
 */

import { Blank, BlankSuggestion } from './blank';
import { StoryType, MadLibStatus } from './enums';

/**
 * Complete MadLib entity
 */
export interface MadLib {
  id: string;
  storyId: string;
  groupId: string;
  submittedBy: string;
  totalBlanks: number;
  blanksCompleted: number;
  status: MadLibStatus;
  submittedAt?: string;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;

  // Nested story info (from API)
  storyTitle?: string;
  storyType?: StoryType;

  // Related entities
  blanks?: Blank[];
}

/**
 * MadLib list item (minimal info)
 */
export interface MadLibListItem {
  id: string;
  storyId: string;
  storyTitle: string;
  storyType: StoryType;
  totalBlanks: number;
  blanksCompleted: number;
  status: MadLibStatus;
  submittedAt?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Request to create a mad lib
 */
export interface MadLibCreateRequest {
  storyId: string;
  groupId: string;
}

/**
 * Request to analyze a story for blanks
 */
export interface StoryAnalysisRequest {
  minBlanks?: number;
  maxBlanks?: number;
  includeRelational?: boolean;
}

/**
 * Response from story analysis
 */
export interface StoryAnalysisResponse {
  storyId: string;
  storyTitle: string;
  suggestions: BlankSuggestion[];
  totalSuggestions: number;
  relationalCount: number;
  traditionalCount: number;
}

/**
 * Paginated list of mad libs
 */
export interface MadLibListResponse {
  items: MadLibListItem[];
  total: number;
  page: number;
  perPage: number;
}

/**
 * Filters for mad lib queries
 */
export interface MadLibFilters {
  groupId?: string;
  status?: MadLibStatus;
  page?: number;
  perPage?: number;
}
