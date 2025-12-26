/**
 * Video Service
 * API service for AI-generated videos
 */
import { api } from './api';
import {
  Video,
  VideoListResponse,
  VideoStatusResponse,
  VideoDetails,
  VideoGenerationRequest,
  VideoGenerationResponse,
  VideoRetryRequest,
  VideoRetryResponse,
  VideoGenerationStatus,
} from '../../../shared/types';

/**
 * Video Service
 */
export const videoService = {
  /**
   * Get video details by ID
   */
  getVideo: async (videoId: string): Promise<VideoDetails> => {
    return api.get<VideoDetails>(`/videos/${videoId}`);
  },

  /**
   * Get video generation status
   */
  getVideoStatus: async (videoId: string): Promise<VideoStatusResponse> => {
    return api.get<VideoStatusResponse>(`/videos/${videoId}/status`);
  },

  /**
   * Get all videos for the current Libber
   */
  getLibberVideos: async (
    status?: VideoGenerationStatus,
    limit: number = 50
  ): Promise<VideoListResponse> => {
    const params = {
      ...(status && { status }),
      limit,
    };
    return api.get<VideoListResponse>('/libbers/videos', params);
  },

  /**
   * Retry a failed video generation
   */
  retryVideo: async (
    videoId: string,
    request: VideoRetryRequest = {}
  ): Promise<VideoRetryResponse> => {
    return api.post<VideoRetryResponse>(`/videos/${videoId}/retry`, request);
  },

  /**
   * Poll video status until completion or timeout
   *
   * @param videoId - Video ID to poll
   * @param onProgress - Callback for progress updates
   * @param maxAttempts - Maximum polling attempts (default: 40, ~10 minutes at 15s intervals)
   * @param intervalMs - Polling interval in milliseconds (default: 15000, 15 seconds)
   * @returns Promise that resolves when video is complete or fails
   */
  pollVideoStatus: async (
    videoId: string,
    onProgress?: (status: VideoStatusResponse) => void,
    maxAttempts: number = 40,
    intervalMs: number = 15000
  ): Promise<VideoStatusResponse> => {
    let attempts = 0;

    const poll = async (): Promise<VideoStatusResponse> => {
      attempts++;

      const status = await videoService.getVideoStatus(videoId);

      // Call progress callback
      if (onProgress) {
        onProgress(status);
      }

      // Check if complete or failed
      if (
        status.status === VideoGenerationStatus.COMPLETED ||
        status.status === VideoGenerationStatus.FAILED
      ) {
        return status;
      }

      // Check if max attempts reached
      if (attempts >= maxAttempts) {
        throw new Error('Video generation polling timeout');
      }

      // Wait and poll again
      await new Promise((resolve) => setTimeout(resolve, intervalMs));
      return poll();
    };

    return poll();
  },

  /**
   * Start polling for a video with automatic store updates
   *
   * This is a convenience method that polls and updates the video store
   *
   * @param videoId - Video ID to poll
   * @param onStatusUpdate - Callback for status updates
   * @param onComplete - Callback when video is ready
   * @param onError - Callback on error
   */
  startPollingWithStore: (
    videoId: string,
    onStatusUpdate?: (status: VideoStatusResponse) => void,
    onComplete?: (status: VideoStatusResponse) => void,
    onError?: (error: Error) => void
  ): void => {
    videoService
      .pollVideoStatus(videoId, onStatusUpdate)
      .then((finalStatus) => {
        if (finalStatus.status === VideoGenerationStatus.COMPLETED) {
          onComplete?.(finalStatus);
        } else if (finalStatus.status === VideoGenerationStatus.FAILED) {
          onError?.(new Error(finalStatus.errorMessage || 'Video generation failed'));
        }
      })
      .catch((error) => {
        onError?.(error);
      });
  },
};

/**
 * Helper function to check if video is ready
 */
export function isVideoReady(status: VideoStatusResponse): boolean {
  return status.status === VideoGenerationStatus.COMPLETED && !!status.cdnUrl;
}

/**
 * Helper function to check if video is still processing
 */
export function isVideoProcessing(status: VideoStatusResponse): boolean {
  return (
    status.status === VideoGenerationStatus.PROCESSING ||
    status.status === VideoGenerationStatus.PENDING
  );
}

/**
 * Helper function to check if video failed
 */
export function isVideoFailed(status: VideoStatusResponse): boolean {
  return status.status === VideoGenerationStatus.FAILED;
}
