/**
 * Dashboard Service (T266-T267)
 * Aggregates data from various APIs for dashboard displays
 */
import { useQuery } from '@tanstack/react-query';
import api from './api';

// Types
export interface UncleMatStats {
  totalStories: number;
  drafts: number;
  awaitingSubmissions: number;
  submissionsToReview: number;
  activeLibbers: number;
  libberProgress: LibberProgress[];
}

export interface LibberProgress {
  userId: string;
  displayName: string;
  avatarUrl?: string;
  sessionsCompleted: number;
  wordsSubmitted: number;
  lastActive: string;
  accuracy: number;
}

export interface LibberStats {
  hasAvailableSession: boolean;
  nextSession: LearningSession | null;
  recentVideos: Video[];
  recentStorybooks: Storybook[];
  unreadFeedbackCount: number;
  achievements: {
    sessions: number;
    words: number;
    streak: number;
  };
}

export interface LearningSession {
  id: string;
  storyId: string;
  storyTitle: string;
  blanksRemaining: number;
  totalBlanks: number;
  createdAt: string;
}

export interface Video {
  id: string;
  title: string;
  thumbnailUrl: string;
  duration: number;
  createdAt: string;
}

export interface Storybook {
  id: string;
  title: string;
  coverUrl: string;
  pages: number;
  createdAt: string;
}

export interface ActiveStory {
  id: string;
  title: string;
  storyType: string;
  status: string;
  isActive: boolean;
  activatedAt: string | null;
  groupId: string | null;
}

export interface ActiveStoryResponse {
  story: ActiveStory | null;
  hasActiveStory: boolean;
}

// API functions
export const dashboardApi = {
  /**
   * Get Uncle Mat dashboard stats
   */
  getUncleMatStats: async (): Promise<UncleMatStats> => {
    // Aggregate from multiple endpoints
    // Note: api.get already uses baseURL with /api/v1, so we use relative paths
    // Use /stories/drafts endpoint which filters by current user (not /stories which returns ALL)
    const [draftsRes, madlibsRes, groupsRes] = await Promise.all([
      api.get('/stories/drafts', { per_page: 100 }),
      api.get('/madlibs', { limit: 100 }),
      api.get('/groups'),
    ]);

    // api.get returns response.data directly
    // draftsRes already contains only user's draft stories with total count
    const draftsList = (draftsRes as any).items || [];
    const drafts = (draftsRes as any).total || draftsList.length;
    const madlibs = (madlibsRes as any).items || [];
    const awaitingSubmissions = madlibs.filter((m: any) =>
      m.status === 'active' || m.status === 'in_progress'
    ).length;

    // Calculate total stories from madlibs (each madlib has a story)
    // Plus drafts that haven't been madlibized yet
    const totalStories = drafts + madlibs.length;

    // Get submissions to review count
    let submissionsToReview = 0;
    try {
      const submissionsRes = await api.get('/submissions/pending');
      submissionsToReview = (submissionsRes as any).total || 0;
    } catch {
      // Endpoint might not exist yet
    }

    // Get Libber progress from groups
    const libberProgress: LibberProgress[] = [];
    // TODO: Implement Libber progress aggregation

    return {
      totalStories,
      drafts,
      awaitingSubmissions,
      submissionsToReview,
      activeLibbers: libberProgress.length,
      libberProgress,
    };
  },

  /**
   * Get Libber dashboard stats
   */
  getLibberStats: async (): Promise<LibberStats> => {
    // Get available session
    let hasAvailableSession = false;
    let nextSession: LearningSession | null = null;

    try {
      const sessionsRes = await api.get('/sessions/available') as any;
      if (sessionsRes.session) {
        hasAvailableSession = true;
        nextSession = {
          id: sessionsRes.session.id,
          storyId: sessionsRes.session.storyId,
          storyTitle: sessionsRes.session.storyTitle,
          blanksRemaining: sessionsRes.session.blanksRemaining,
          totalBlanks: sessionsRes.session.totalBlanks,
          createdAt: sessionsRes.session.createdAt,
        };
      }
    } catch {
      // No session available
    }

    // Get recent videos
    let recentVideos: Video[] = [];
    try {
      const videosRes = await api.get('/videos', { limit: 6 }) as any;
      recentVideos = (videosRes.items || []).map((v: any) => ({
        id: v.id,
        title: v.title,
        thumbnailUrl: v.thumbnailUrl,
        duration: v.duration,
        createdAt: v.createdAt,
      }));
    } catch {
      // Videos endpoint might not exist yet
    }

    // Get recent storybooks
    let recentStorybooks: Storybook[] = [];
    try {
      const storybooksRes = await api.get('/storybooks', { limit: 4 }) as any;
      recentStorybooks = (storybooksRes.items || []).map((s: any) => ({
        id: s.id,
        title: s.title,
        coverUrl: s.coverUrl,
        pages: s.pages,
        createdAt: s.createdAt,
      }));
    } catch {
      // Storybooks endpoint might not exist yet
    }

    // Get unread feedback count
    let unreadFeedbackCount = 0;
    try {
      const feedbackRes = await api.get('/feedback/unread-count') as any;
      unreadFeedbackCount = feedbackRes.count || 0;
    } catch {
      // Feedback endpoint might not exist yet
    }

    // Get achievements (placeholder)
    const achievements = {
      sessions: 0,
      words: 0,
      streak: 0,
    };

    return {
      hasAvailableSession,
      nextSession,
      recentVideos,
      recentStorybooks,
      unreadFeedbackCount,
      achievements,
    };
  },

  /**
   * Get active story for a group
   */
  getActiveStory: async (groupId: string): Promise<ActiveStoryResponse> => {
    return api.get(`/groups/${groupId}/active-story`) as Promise<ActiveStoryResponse>;
  },

  /**
   * Get stories available to a Libber
   */
  getLibberStories: async (includeInactive = false) => {
    return api.get('/stories/libber/available', { includeInactive });
  },

  /**
   * Activate a story
   */
  activateStory: async (storyId: string) => {
    return api.post(`/stories/${storyId}/activate`);
  },

  /**
   * Deactivate a story
   */
  deactivateStory: async (storyId: string) => {
    return api.post(`/stories/${storyId}/deactivate`);
  },

  /**
   * Check if user can interact with a story
   */
  canInteractWithStory: async (storyId: string) => {
    return api.get(`/stories/${storyId}/can-interact`);
  },
};

// React Query hooks
export function useUncleMatStats() {
  return useQuery({
    queryKey: ['dashboard', 'uncle-mat-stats'],
    queryFn: dashboardApi.getUncleMatStats,
    staleTime: 30000, // 30 seconds
    refetchInterval: 60000, // Refresh every minute
  });
}

export function useLibberStats() {
  return useQuery({
    queryKey: ['dashboard', 'libber-stats'],
    queryFn: dashboardApi.getLibberStats,
    staleTime: 30000,
    refetchInterval: 60000,
  });
}

export function useActiveStory(groupId: string | undefined) {
  return useQuery({
    queryKey: ['active-story', groupId],
    queryFn: () => dashboardApi.getActiveStory(groupId!),
    enabled: !!groupId,
    staleTime: 10000,
  });
}

export function useLibberStories(includeInactive = false) {
  return useQuery({
    queryKey: ['libber-stories', includeInactive],
    queryFn: () => dashboardApi.getLibberStories(includeInactive),
    staleTime: 30000,
  });
}

export function useStoryInteraction(storyId: string | undefined) {
  return useQuery({
    queryKey: ['story-interaction', storyId],
    queryFn: () => dashboardApi.canInteractWithStory(storyId!),
    enabled: !!storyId,
    staleTime: 10000,
  });
}
