/**
 * Video Types
 * TypeScript types for AI-generated videos
 */

/**
 * Video generation status
 */
export enum VideoGenerationStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  FAILED = 'failed',
}

/**
 * Video generation metadata
 */
export interface VideoMetadata {
  word: string;
  blankType: string;
  context: string;
  style: string;
  characters: string[];
  sceneDescription: string;
  referenceWord?: string;
  relationshipType?: string;
}

/**
 * Video entity
 */
export interface Video {
  id: string;
  wordSubmissionId: string;
  libberId: string;
  sessionId: string;
  promptText: string;
  generationMetadata: VideoMetadata;
  status: VideoGenerationStatus;
  runwayTaskId?: string;
  processingStartedAt?: string;
  completedAt?: string;
  failedAt?: string;
  s3Key?: string;
  cdnUrl?: string;
  durationSeconds?: number;
  fileSizeBytes?: number;
  errorMessage?: string;
  retryCount: number;
  createdAt: string;
  updatedAt: string;
}

/**
 * Video list item (minimal info)
 */
export interface VideoListItem {
  id: string;
  wordSubmissionId: string;
  status: VideoGenerationStatus;
  cdnUrl?: string;
  durationSeconds?: number;
  createdAt: string;
}

/**
 * Video list response
 */
export interface VideoListResponse {
  items: VideoListItem[];
  total: number;
}

/**
 * Video status response with progress
 */
export interface VideoStatusResponse {
  id: string;
  status: VideoGenerationStatus;
  progress: number; // 0-100
  cdnUrl?: string;
  errorMessage?: string;
  estimatedCompletionSeconds?: number;
  processingDurationSeconds?: number;
}

/**
 * Video details with context
 */
export interface VideoDetails {
  video: Video;
  word: string;
  blankType: string;
  libberDisplayName: string;
  sessionNumber: number;
  storyTitle?: string;
}

/**
 * Video generation request
 */
export interface VideoGenerationRequest {
  wordSubmissionId: string;
}

/**
 * Video generation response
 */
export interface VideoGenerationResponse {
  video: Video;
  message: string;
  estimatedCompletionTime: string;
}

/**
 * Video retry request
 */
export interface VideoRetryRequest {
  // Empty request body
}

/**
 * Video retry response
 */
export interface VideoRetryResponse {
  video: Video;
  message: string;
  retryCount: number;
}

/**
 * Video stats for analytics
 */
export interface VideoStats {
  totalVideos: number;
  pending: number;
  processing: number;
  completed: number;
  failed: number;
  totalDurationSeconds: number;
  totalFileSizeBytes: number;
  averageGenerationTimeSeconds?: number;
}

/**
 * Helper functions
 */

/**
 * Check if video is ready for playback
 */
export function isVideoReady(video: Video): boolean {
  return video.status === VideoGenerationStatus.COMPLETED && !!video.cdnUrl;
}

/**
 * Check if video is still processing
 */
export function isVideoProcessing(video: Video): boolean {
  return video.status === VideoGenerationStatus.PROCESSING;
}

/**
 * Check if video generation failed
 */
export function isVideoFailed(video: Video): boolean {
  return video.status === VideoGenerationStatus.FAILED;
}

/**
 * Check if video can be retried
 */
export function canRetryVideo(video: Video, maxRetries: number = 3): boolean {
  return isVideoFailed(video) && video.retryCount < maxRetries;
}

/**
 * Get video status display text
 */
export function getVideoStatusText(status: VideoGenerationStatus): string {
  const statusText: Record<VideoGenerationStatus, string> = {
    [VideoGenerationStatus.PENDING]: 'Waiting to start',
    [VideoGenerationStatus.PROCESSING]: 'Generating your video...',
    [VideoGenerationStatus.COMPLETED]: 'Ready to watch!',
    [VideoGenerationStatus.FAILED]: 'Generation failed',
  };
  return statusText[status] || 'Unknown status';
}

/**
 * Get progress color based on status
 */
export function getVideoProgressColor(status: VideoGenerationStatus): string {
  const colors: Record<VideoGenerationStatus, string> = {
    [VideoGenerationStatus.PENDING]: 'gray',
    [VideoGenerationStatus.PROCESSING]: 'blue',
    [VideoGenerationStatus.COMPLETED]: 'green',
    [VideoGenerationStatus.FAILED]: 'red',
  };
  return colors[status] || 'gray';
}

/**
 * Format video duration for display
 */
export function formatVideoDuration(seconds?: number): string {
  if (!seconds) return '--:--';

  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;

  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Format file size for display
 */
export function formatFileSize(bytes?: number): string {
  if (!bytes) return '--';

  const units = ['B', 'KB', 'MB', 'GB'];
  let size = bytes;
  let unitIndex = 0;

  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex++;
  }

  return `${size.toFixed(1)} ${units[unitIndex]}`;
}
