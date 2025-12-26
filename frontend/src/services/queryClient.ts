/**
 * React Query Client Configuration
 * Manages server state and caching for Uncle Mad Libs
 */
import { QueryClient, DefaultOptions } from '@tanstack/react-query';

const queryConfig: DefaultOptions = {
  queries: {
    // Stale time: Data is considered fresh for 1 minute
    staleTime: 60 * 1000,
    // Cache time: Unused data is garbage collected after 5 minutes
    gcTime: 5 * 60 * 1000,
    // Retry failed requests up to 3 times
    retry: 3,
    // Retry delay with exponential backoff
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
    // Refetch on window focus for real-time updates
    refetchOnWindowFocus: true,
    // Don't refetch on reconnect by default
    refetchOnReconnect: false,
    // Don't refetch on mount if data is fresh
    refetchOnMount: false,
  },
  mutations: {
    // Retry mutations once on network errors
    retry: 1,
    // Network mode: online only (don't queue mutations offline)
    networkMode: 'online',
  },
};

export const queryClient = new QueryClient({
  defaultOptions: queryConfig,
});

/**
 * Query keys factory for consistent cache key management
 */
export const queryKeys = {
  // Auth
  auth: {
    me: ['auth', 'me'] as const,
  },
  // Users
  users: {
    all: ['users'] as const,
    detail: (id: string) => ['users', id] as const,
  },
  // Groups
  groups: {
    all: ['groups'] as const,
    detail: (id: string) => ['groups', id] as const,
    members: (groupId: string) => ['groups', groupId, 'members'] as const,
  },
  // Stories
  stories: {
    all: ['stories'] as const,
    detail: (id: string) => ['stories', id] as const,
    byGroup: (groupId: string) => ['stories', 'group', groupId] as const,
    byUser: (userId: string) => ['stories', 'user', userId] as const,
  },
  // Chat
  chat: {
    session: (sessionId: string) => ['chat', 'session', sessionId] as const,
    history: (sessionId: string) => ['chat', 'history', sessionId] as const,
  },
  // Mad Libs
  madLibs: {
    all: ['madLibs'] as const,
    detail: (id: string) => ['madLibs', id] as const,
    byStory: (storyId: string) => ['madLibs', 'story', storyId] as const,
  },
  // Sessions
  sessions: {
    all: ['sessions'] as const,
    detail: (id: string) => ['sessions', id] as const,
    byMadLib: (madLibId: string) => ['sessions', 'madLib', madLibId] as const,
    active: ['sessions', 'active'] as const,
  },
  // Story Books
  storyBooks: {
    all: ['storyBooks'] as const,
    detail: (id: string) => ['storyBooks', id] as const,
    byStory: (storyId: string) => ['storyBooks', 'story', storyId] as const,
  },
} as const;

/**
 * Error handler for React Query
 */
export const handleQueryError = (error: unknown): string => {
  if (error instanceof Error) {
    return error.message;
  }
  if (typeof error === 'string') {
    return error;
  }
  return 'An unexpected error occurred';
};
