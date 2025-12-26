/**
 * Video Store
 * Manages video generation and playback state using Zustand
 */
import { create } from 'zustand';
import {
  Video,
  VideoListItem,
  VideoStatusResponse,
  VideoDetails,
  VideoGenerationStatus,
} from '../../../shared/types';

export interface VideoState {
  // Current video data
  currentVideo: Video | null;
  currentVideoDetails: VideoDetails | null;
  videos: VideoListItem[];

  // Polling state
  pollingVideoIds: Set<string>; // Videos currently being polled for status
  statusCache: Map<string, VideoStatusResponse>; // Cached status responses

  // UI state
  isLoadingVideo: boolean;
  isLoadingVideos: boolean;
  isGenerating: boolean;
  isRetrying: boolean;

  // Error state
  error: string | null;

  // Actions - Video
  setCurrentVideo: (video: Video | null) => void;
  setCurrentVideoDetails: (details: VideoDetails | null) => void;
  updateVideoField: (field: keyof Video, value: any) => void;

  // Actions - Video List
  setVideos: (videos: VideoListItem[]) => void;
  addVideo: (video: VideoListItem) => void;
  updateVideoInList: (videoId: string, updates: Partial<VideoListItem>) => void;
  removeVideo: (videoId: string) => void;

  // Actions - Polling
  startPolling: (videoId: string) => void;
  stopPolling: (videoId: string) => void;
  isPolling: (videoId: string) => boolean;
  updateStatus: (videoId: string, status: VideoStatusResponse) => void;
  getStatus: (videoId: string) => VideoStatusResponse | undefined;

  // Actions - Loading states
  setLoadingVideo: (loading: boolean) => void;
  setLoadingVideos: (loading: boolean) => void;
  setGenerating: (generating: boolean) => void;
  setRetrying: (retrying: boolean) => void;

  // Actions - Error
  setError: (error: string | null) => void;

  // Actions - Reset
  reset: () => void;
  clearCurrent: () => void;
}

export const useVideoStore = create<VideoState>((set, get) => ({
  // Initial state
  currentVideo: null,
  currentVideoDetails: null,
  videos: [],
  pollingVideoIds: new Set(),
  statusCache: new Map(),
  isLoadingVideo: false,
  isLoadingVideos: false,
  isGenerating: false,
  isRetrying: false,
  error: null,

  // Video actions
  setCurrentVideo: (video) => set({ currentVideo: video }),

  setCurrentVideoDetails: (details) => set({ currentVideoDetails: details }),

  updateVideoField: (field, value) =>
    set((state) => ({
      currentVideo: state.currentVideo
        ? { ...state.currentVideo, [field]: value }
        : null,
    })),

  // Video list actions
  setVideos: (videos) => set({ videos }),

  addVideo: (video) =>
    set((state) => ({
      videos: [video, ...state.videos], // Add to beginning
    })),

  updateVideoInList: (videoId, updates) =>
    set((state) => ({
      videos: state.videos.map((video) =>
        video.id === videoId ? { ...video, ...updates } : video
      ),
      // Also update current video if it matches
      currentVideo:
        state.currentVideo?.id === videoId
          ? { ...state.currentVideo, ...updates }
          : state.currentVideo,
    })),

  removeVideo: (videoId) =>
    set((state) => ({
      videos: state.videos.filter((video) => video.id !== videoId),
    })),

  // Polling actions
  startPolling: (videoId) =>
    set((state) => {
      const newPolling = new Set(state.pollingVideoIds);
      newPolling.add(videoId);
      return { pollingVideoIds: newPolling };
    }),

  stopPolling: (videoId) =>
    set((state) => {
      const newPolling = new Set(state.pollingVideoIds);
      newPolling.delete(videoId);
      return { pollingVideoIds: newPolling };
    }),

  isPolling: (videoId) => get().pollingVideoIds.has(videoId),

  updateStatus: (videoId, status) =>
    set((state) => {
      const newCache = new Map(state.statusCache);
      newCache.set(videoId, status);
      return { statusCache: newCache };
    }),

  getStatus: (videoId) => get().statusCache.get(videoId),

  // Loading state actions
  setLoadingVideo: (loading) => set({ isLoadingVideo: loading }),

  setLoadingVideos: (loading) => set({ isLoadingVideos: loading }),

  setGenerating: (generating) => set({ isGenerating: generating }),

  setRetrying: (retrying) => set({ isRetrying: retrying }),

  // Error actions
  setError: (error) => set({ error }),

  // Reset actions
  reset: () =>
    set({
      currentVideo: null,
      currentVideoDetails: null,
      videos: [],
      pollingVideoIds: new Set(),
      statusCache: new Map(),
      isLoadingVideo: false,
      isLoadingVideos: false,
      isGenerating: false,
      isRetrying: false,
      error: null,
    }),

  clearCurrent: () =>
    set({
      currentVideo: null,
      currentVideoDetails: null,
      error: null,
    }),
}));

/**
 * Helper hook to check if a video is ready
 */
export function useIsVideoReady(videoId?: string): boolean {
  const currentVideo = useVideoStore((state) => state.currentVideo);
  const status = useVideoStore((state) =>
    videoId ? state.getStatus(videoId) : undefined
  );

  if (!videoId) return false;

  // Check status cache first
  if (status) {
    return status.status === VideoGenerationStatus.COMPLETED && !!status.cdnUrl;
  }

  // Fall back to current video
  if (currentVideo?.id === videoId) {
    return (
      currentVideo.status === VideoGenerationStatus.COMPLETED &&
      !!currentVideo.cdnUrl
    );
  }

  return false;
}

/**
 * Helper hook to get video progress
 */
export function useVideoProgress(videoId?: string): number {
  const status = useVideoStore((state) =>
    videoId ? state.getStatus(videoId) : undefined
  );

  return status?.progress ?? 0;
}

/**
 * Helper hook to check if any videos are processing
 */
export function useHasProcessingVideos(): boolean {
  const videos = useVideoStore((state) => state.videos);

  return videos.some(
    (video) => video.status === VideoGenerationStatus.PROCESSING
  );
}
