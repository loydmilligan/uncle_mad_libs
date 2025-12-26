/**
 * Story API Service
 * Handles story CRUD operations
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Story,
  StoryCreateRequest,
  StoryUpdateRequest,
  StoryListResponse,
  StoryFilters,
} from '../../../shared/types';
import api from './api';
import { queryKeys } from './queryClient';
import { useStoryStore } from '../store/storyStore';

/**
 * Story API endpoints
 */
export const storyApi = {
  /**
   * Create a new story
   */
  createStory: async (data: StoryCreateRequest): Promise<Story> => {
    return api.post<Story>('/stories', data);
  },

  /**
   * Get a story by ID
   */
  getStory: async (storyId: string): Promise<Story> => {
    return api.get<Story>(`/stories/${storyId}`);
  },

  /**
   * Update a story
   */
  updateStory: async (storyId: string, data: StoryUpdateRequest): Promise<Story> => {
    return api.put<Story>(`/stories/${storyId}`, data);
  },

  /**
   * Finalize a story
   */
  finalizeStory: async (storyId: string): Promise<Story> => {
    return api.post<Story>(`/stories/${storyId}/finalize`);
  },

  /**
   * List stories with filters
   */
  listStories: async (filters: StoryFilters = {}): Promise<StoryListResponse> => {
    return api.get<StoryListResponse>('/stories', filters);
  },

  /**
   * Delete a story
   */
  deleteStory: async (storyId: string): Promise<void> => {
    return api.delete(`/stories/${storyId}`);
  },

  /**
   * List draft stories
   */
  listDrafts: async (params?: {
    groupId?: string;
    page?: number;
    perPage?: number;
  }): Promise<StoryListResponse> => {
    return api.get<StoryListResponse>('/stories/drafts', { params });
  },
};

/**
 * Hook to create a story
 */
export const useCreateStory = () => {
  const queryClient = useQueryClient();
  const setCurrentStory = useStoryStore((state) => state.setCurrentStory);
  const setSaving = useStoryStore((state) => state.setSaving);

  return useMutation({
    mutationFn: storyApi.createStory,
    onMutate: () => {
      setSaving(true);
    },
    onSuccess: (story) => {
      setCurrentStory(story);
      queryClient.invalidateQueries({ queryKey: queryKeys.stories.all });
      setSaving(false);
    },
    onError: () => {
      setSaving(false);
    },
  });
};

/**
 * Hook to get a story by ID
 */
export const useStory = (storyId: string | null) => {
  const setCurrentStory = useStoryStore((state) => state.setCurrentStory);

  return useQuery({
    queryKey: queryKeys.stories.detail(storyId || ''),
    queryFn: () => storyApi.getStory(storyId!),
    enabled: !!storyId,
    staleTime: 30 * 1000, // 30 seconds
    select: (data) => {
      setCurrentStory(data);
      return data;
    },
  });
};

/**
 * Hook to update a story
 */
export const useUpdateStory = () => {
  const queryClient = useQueryClient();
  const setCurrentStory = useStoryStore((state) => state.setCurrentStory);
  const setSaving = useStoryStore((state) => state.setSaving);

  return useMutation({
    mutationFn: ({ storyId, data }: { storyId: string; data: StoryUpdateRequest }) =>
      storyApi.updateStory(storyId, data),
    onMutate: () => {
      setSaving(true);
    },
    onSuccess: (story) => {
      setCurrentStory(story);
      queryClient.invalidateQueries({ queryKey: queryKeys.stories.detail(story.id) });
      queryClient.invalidateQueries({ queryKey: queryKeys.stories.all });
      setSaving(false);
    },
    onError: () => {
      setSaving(false);
    },
  });
};

/**
 * Hook to finalize a story
 */
export const useFinalizeStory = () => {
  const queryClient = useQueryClient();
  const setCurrentStory = useStoryStore((state) => state.setCurrentStory);

  return useMutation({
    mutationFn: storyApi.finalizeStory,
    onSuccess: (story) => {
      setCurrentStory(story);
      queryClient.invalidateQueries({ queryKey: queryKeys.stories.detail(story.id) });
      queryClient.invalidateQueries({ queryKey: queryKeys.stories.all });
    },
  });
};

/**
 * Hook to list stories
 */
export const useStories = (filters: StoryFilters = {}) => {
  return useQuery({
    queryKey: [...queryKeys.stories.all, filters],
    queryFn: () => storyApi.listStories(filters),
    staleTime: 30 * 1000, // 30 seconds
  });
};

/**
 * Hook to delete a story
 */
export const useDeleteStory = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: storyApi.deleteStory,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.stories.all });
    },
  });
};

/**
 * Hook to list draft stories
 */
export const useDraftStories = (params?: {
  groupId?: string;
  page?: number;
  perPage?: number;
}) => {
  return useQuery({
    queryKey: [...queryKeys.stories.all, 'drafts', params],
    queryFn: () => storyApi.listDrafts(params),
    staleTime: 30 * 1000, // 30 seconds
  });
};
