/**
 * Storybook types for Uncle Mad Libs
 * Final assembled story books combining videos, images, and narration
 */

export enum StoryBookStatus {
  DRAFT = 'draft',
  ASSEMBLING = 'assembling',
  ASSEMBLED = 'assembled',
  PUBLISHED = 'published',
}

export enum NarrationType {
  NONE = 'none',
  RECORDED = 'recorded', // Uncle Mat records their voice
  TTS = 'tts', // Text-to-speech generated
}

export enum AssetType {
  VIDEO = 'video',
  IMAGE = 'image',
  AUDIO = 'audio',
  TRANSITION_IMAGE = 'transition_image',
}

// Timeline segment
export interface TimelineSegment {
  asset_id: string;
  start_time: number; // seconds
  duration: number; // seconds
  asset_type: AssetType;
  transition?: 'fade' | 'cut' | 'none';
}

export interface TimelineData {
  segments: TimelineSegment[];
  total_duration: number; // seconds
}

// TTS configuration
export interface TTSConfig {
  service: 'elevenlabs' | 'azure' | 'google';
  voice_id: string;
  settings?: Record<string, any>;
}

// Story book asset
export interface StoryBookAsset {
  id: string;
  storybook_id: string;
  video_id?: string;
  submission_id?: string;
  asset_type: AssetType;
  asset_url: string;
  thumbnail_url?: string;
  position: number;
  duration?: number; // seconds
  title?: string;
  caption?: string;
  generation_prompt?: string;
  generation_params?: Record<string, any>;
  extra_metadata?: Record<string, any>;
  created_at: string;
  updated_at: string;
}

// Main story book interface
export interface StoryBook {
  id: string;
  madlib_id: string;
  uncle_mat_id: string;
  title: string;
  description?: string;
  status: StoryBookStatus;
  narration_type: NarrationType;
  narration_url?: string;
  narration_duration?: number; // seconds
  timeline: TimelineData;
  published_url?: string;
  published_at?: string;
  total_duration?: number; // seconds
  view_count: number;
  extra_metadata?: Record<string, any>;
  created_at: string;
  updated_at: string;
  assets?: StoryBookAsset[];
}

// Request types
export interface StoryBookCreateRequest {
  title: string;
  description?: string;
}

export interface TimelineUpdateRequest {
  timeline: TimelineData;
}

export interface ImageGenerationRequest {
  prompt: string;
  position: number;
  style?: string;
}

export interface NarrationUploadRequest {
  narration_type: NarrationType;
  duration?: number;
  tts_config?: TTSConfig;
}

export interface NarrationGenerateRequest {
  text: string;
  tts_config: TTSConfig;
}

export interface PublishRequest {
  confirm: boolean;
}

// Response types
export interface StoryBookListItem {
  id: string;
  madlib_id: string;
  title: string;
  status: StoryBookStatus;
  total_duration?: number;
  view_count: number;
  created_at: string;
  published_at?: string;
}

export interface StoryBookListResponse {
  items: StoryBookListItem[];
  total: number;
  page: number;
  per_page: number;
}

export interface ImageGenerationResponse {
  asset_id: string;
  asset_url: string;
  thumbnail_url?: string;
  position: number;
}

export interface NarrationResponse {
  narration_url: string;
  narration_duration: number;
  narration_type: NarrationType;
}
