/**
 * Blank Types
 * TypeScript types for mad lib blanks and word submissions
 */

import { BlankType, BlankStatus } from './enums';

/**
 * Educational content for a blank
 */
export interface EducationalContent {
  definition: string;
  examples: string[];
  referenceWord?: string;
  miniGameType?: string;
  miniGameData?: Record<string, any>;
}

/**
 * Complete Blank entity
 */
export interface Blank {
  id: string;
  madLibId: string;
  positionInStory: number;
  contextBefore: string;
  contextAfter: string;
  blankType: BlankType;
  originalWord: string;
  hint?: string;
  referenceWord?: string;
  referencePosition?: number;
  educationalContent: EducationalContent;
  finalWordSubmissionId?: string;
  status: BlankStatus;
  createdAt: string;
  updatedAt: string;
}

/**
 * Blank list item (minimal info)
 */
export interface BlankListItem {
  id: string;
  positionInStory: number;
  blankType: BlankType;
  originalWord: string;
  hint?: string;
  referenceWord?: string;
  status: BlankStatus;
}

/**
 * Request to create a blank
 */
export interface BlankCreateRequest {
  positionInStory: number;
  blankType: BlankType;
  originalWord: string;
  contextBefore?: string;
  contextAfter?: string;
  hint?: string;
  referenceWord?: string;
  referencePosition?: number;
}

/**
 * Request to update a blank
 */
export interface BlankUpdateRequest {
  hint?: string;
  blankType?: BlankType;
}

/**
 * Request to update multiple blanks
 */
export interface BlanksUpdateRequest {
  blanks: BlankCreateRequest[];
}

/**
 * Response after updating blanks
 */
export interface BlanksUpdateResponse {
  created: number;
  updated: number;
  errors: string[];
  totalBlanks: number;
}

/**
 * Blank suggestion from AI analysis
 */
export interface BlankSuggestion {
  position: number;
  originalWord: string;
  blankType: string;
  contextBefore: string;
  contextAfter: string;
  hint?: string;
  referenceWord?: string;
  referencePosition?: number;
}

/**
 * Request to validate a word submission
 */
export interface BlankValidationRequest {
  word: string;
}

/**
 * Response from blank validation
 */
export interface BlankValidationResponse {
  isValid: boolean;
  feedback: string;
  suggestions: string[];
}

/**
 * Helper to check if a blank type is relational
 */
export function isRelationalBlankType(blankType: BlankType): boolean {
  return [
    BlankType.RHYME,
    BlankType.HOMOPHONE,
    BlankType.SYNONYM,
    BlankType.ANTONYM,
  ].includes(blankType);
}

/**
 * Get display name for blank type
 */
export function getBlankTypeDisplayName(blankType: BlankType): string {
  const names: Record<BlankType, string> = {
    [BlankType.NOUN]: 'Noun',
    [BlankType.PROPER_NOUN]: 'Proper Noun',
    [BlankType.VERB]: 'Verb',
    [BlankType.ADJECTIVE]: 'Adjective',
    [BlankType.ADVERB]: 'Adverb',
    [BlankType.INTERJECTION]: 'Interjection',
    [BlankType.INTERROGATIVE]: 'Question Word',
    [BlankType.HOMOPHONE]: 'Sounds Like',
    [BlankType.SYNONYM]: 'Similar Meaning',
    [BlankType.ANTONYM]: 'Opposite',
    [BlankType.RHYME]: 'Rhymes With',
  };
  return names[blankType] || blankType;
}
