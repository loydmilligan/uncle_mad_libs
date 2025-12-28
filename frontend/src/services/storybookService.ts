/**
 * Storybook API Service
 * Handles storybook assembly operations
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  StoryBook,
  StoryBookCreateRequest,
  TimelineUpdateRequest,
  ImageGenerationRequest,
  ImageGenerationResponse,
  NarrationGenerateRequest,
  NarrationResponse,
  PublishRequest,
} from '../../../shared/types';
import api from './api';
import { queryKeys } from './queryClient';
import { useStorybookStore } from '../store/storybookStore';

/**
 * Storybook API endpoints
 */
export const storybookApi = {
  /**
   * Create a new storybook from a madlib
   */
  createStorybook: async (
    madlibId: string,
    data: StoryBookCreateRequest
  ): Promise<StoryBook> => {
    return api.post<StoryBook>(`/storybooks/madlibs/${madlibId}/storybook`, data);
  },

  /**
   * Get a storybook by ID
   */
  getStorybook: async (storybookId: string, includeAssets = false): Promise<StoryBook> => {
    return api.get<StoryBook>(`/storybooks/${storybookId}`, {
      params: { include_assets: includeAssets },
    });
  },

  /**
   * Update storybook timeline
   */
  updateTimeline: async (
    storybookId: string,
    data: TimelineUpdateRequest
  ): Promise<StoryBook> => {
    return api.put<StoryBook>(`/storybooks/${storybookId}/timeline`, data);
  },

  /**
   * Generate a transition image
   */
  generateImage: async (
    storybookId: string,
    data: ImageGenerationRequest
  ): Promise<ImageGenerationResponse> => {
    return api.post<ImageGenerationResponse>(
      `/storybooks/${storybookId}/images`,
      data
    );
  },

  /**
   * Upload narration audio file
   */
  uploadNarration: async (
    storybookId: string,
    audioFile: File,
    duration: number
  ): Promise<NarrationResponse> => {
    const formData = new FormData();
    formData.append('audio_file', audioFile);
    formData.append('narration_type', 'upload');
    formData.append('duration', duration.toString());

    return api.post<NarrationResponse>(
      `/storybooks/${storybookId}/narration`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
  },

  /**
   * Generate TTS narration
   */
  generateNarration: async (
    storybookId: string,
    data: NarrationGenerateRequest
  ): Promise<NarrationResponse> => {
    return api.post<NarrationResponse>(
      `/storybooks/${storybookId}/narration?narration_type=generate`,
      data
    );
  },

  /**
   * Publish storybook
   */
  publishStorybook: async (
    storybookId: string,
    data: PublishRequest
  ): Promise<StoryBook> => {
    return api.post<StoryBook>(`/storybooks/${storybookId}/publish`, data);
  },
};

/**
 * React Query hooks for storybooks
 */

/**
 * Hook to create a storybook
 */
export const useCreateStorybook = () => {
  const queryClient = useQueryClient();
  const { setCurrentStorybook } = useStorybookStore();

  return useMutation({
    mutationFn: ({ madlibId, data }: { madlibId: string; data: StoryBookCreateRequest }) =>
      storybookApi.createStorybook(madlibId, data),
    onSuccess: (storybook) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.storyBooks.all });
      setCurrentStorybook(storybook);
    },
  });
};

/**
 * Hook to fetch a storybook
 */
export const useStorybook = (storybookId: string | null, includeAssets = false) => {
  const { setCurrentStorybook } = useStorybookStore();

  return useQuery({
    queryKey: queryKeys.storyBooks.detail(storybookId || ''),
    queryFn: () => storybookApi.getStorybook(storybookId!, includeAssets),
    enabled: !!storybookId,
    onSuccess: (storybook) => {
      setCurrentStorybook(storybook);
    },
  });
};

/**
 * Hook to update timeline
 */
export const useUpdateTimeline = () => {
  const queryClient = useQueryClient();
  const { setTimeline } = useStorybookStore();

  return useMutation({
    mutationFn: ({
      storybookId,
      data,
    }: {
      storybookId: string;
      data: TimelineUpdateRequest;
    }) => storybookApi.updateTimeline(storybookId, data),
    onSuccess: (storybook) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.storyBooks.detail(storybook.id),
      });
      setTimeline(storybook.timeline);
    },
  });
};

/**
 * Hook to generate transition image
 */
export const useGenerateImage = () => {
  const queryClient = useQueryClient();
  const { setGeneratingImage, addAsset } = useStorybookStore();

  return useMutation({
    mutationFn: ({
      storybookId,
      data,
    }: {
      storybookId: string;
      data: ImageGenerationRequest;
    }) => storybookApi.generateImage(storybookId, data),
    onMutate: () => {
      setGeneratingImage(true);
    },
    onSuccess: (response, variables) => {
      setGeneratingImage(false);
      queryClient.invalidateQueries({
        queryKey: queryKeys.storyBooks.detail(variables.storybookId),
      });
    },
    onError: () => {
      setGeneratingImage(false);
    },
  });
};

/**
 * Hook to upload narration
 */
export const useUploadNarration = () => {
  const queryClient = useQueryClient();
  const { setUploadingNarration, setNarration } = useStorybookStore();

  return useMutation({
    mutationFn: ({
      storybookId,
      audioFile,
      duration,
    }: {
      storybookId: string;
      audioFile: File;
      duration: number;
    }) => storybookApi.uploadNarration(storybookId, audioFile, duration),
    onMutate: () => {
      setUploadingNarration(true);
    },
    onSuccess: (response, variables) => {
      setUploadingNarration(false);
      setNarration(
        response.narration_url,
        response.narration_duration,
        response.narration_type
      );
      queryClient.invalidateQueries({
        queryKey: queryKeys.storyBooks.detail(variables.storybookId),
      });
    },
    onError: () => {
      setUploadingNarration(false);
    },
  });
};

/**
 * Hook to generate TTS narration
 */
export const useGenerateNarration = () => {
  const queryClient = useQueryClient();
  const { setUploadingNarration, setNarration } = useStorybookStore();

  return useMutation({
    mutationFn: ({
      storybookId,
      data,
    }: {
      storybookId: string;
      data: NarrationGenerateRequest;
    }) => storybookApi.generateNarration(storybookId, data),
    onMutate: () => {
      setUploadingNarration(true);
    },
    onSuccess: (response, variables) => {
      setUploadingNarration(false);
      setNarration(
        response.narration_url,
        response.narration_duration,
        response.narration_type
      );
      queryClient.invalidateQueries({
        queryKey: queryKeys.storyBooks.detail(variables.storybookId),
      });
    },
    onError: () => {
      setUploadingNarration(false);
    },
  });
};

/**
 * Hook to publish storybook
 */
export const usePublishStorybook = () => {
  const queryClient = useQueryClient();
  const { setPublishing } = useStorybookStore();

  return useMutation({
    mutationFn: ({ storybookId, data }: { storybookId: string; data: PublishRequest }) =>
      storybookApi.publishStorybook(storybookId, data),
    onMutate: () => {
      setPublishing(true);
    },
    onSuccess: (storybook) => {
      setPublishing(false);
      queryClient.invalidateQueries({
        queryKey: queryKeys.storyBooks.detail(storybook.id),
      });
      queryClient.invalidateQueries({ queryKey: queryKeys.storyBooks.all });
    },
    onError: () => {
      setPublishing(false);
    },
  });
};
