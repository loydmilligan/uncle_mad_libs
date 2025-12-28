/**
 * MadLib API Service
 * Handles API calls for mad lib creation and management
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  MadLib,
  MadLibCreateRequest,
  MadLibListResponse,
  MadLibFilters,
  StoryAnalysisRequest,
  StoryAnalysisResponse,
  BlanksUpdateRequest,
  BlanksUpdateResponse,
} from '../../../shared/types';
import api from './api';
import { queryKeys } from './queryClient';
import { useMadLibStore } from '../store/madlibStore';

/**
 * MadLib API endpoints
 */
export const madlibApi = {
  /**
   * Analyze a story for blank suggestions
   */
  analyzeStory: async (
    storyId: string,
    params: StoryAnalysisRequest = {}
  ): Promise<StoryAnalysisResponse> => {
    return api.post<StoryAnalysisResponse>(
      `/madlibs/stories/${storyId}/analyze`,
      params
    );
  },

  /**
   * Create a mad lib
   */
  createMadLib: async (data: MadLibCreateRequest): Promise<MadLib> => {
    // Transform camelCase to snake_case for backend API
    const payload = {
      story_id: data.storyId,
      group_id: data.groupId,
    };
    return api.post<MadLib>('/madlibs', payload);
  },

  /**
   * Get a mad lib by ID
   */
  getMadLib: async (madlibId: string): Promise<MadLib> => {
    return api.get<MadLib>(`/madlibs/${madlibId}`);
  },

  /**
   * Update mad lib blanks
   */
  updateBlanks: async (
    madlibId: string,
    data: BlanksUpdateRequest
  ): Promise<BlanksUpdateResponse> => {
    return api.put<BlanksUpdateResponse>(`/madlibs/${madlibId}/blanks`, data);
  },

  /**
   * Submit mad lib to Libbers
   */
  submitMadLib: async (madlibId: string): Promise<MadLib> => {
    return api.post<MadLib>(`/madlibs/${madlibId}/submit`);
  },

  /**
   * List mad libs with filters
   */
  listMadLibs: async (filters: MadLibFilters = {}): Promise<MadLibListResponse> => {
    const params = new URLSearchParams();
    if (filters.groupId) params.append('group_id', filters.groupId);
    if (filters.status) params.append('status', filters.status);
    if (filters.page) params.append('page', filters.page.toString());
    if (filters.perPage) params.append('per_page', filters.perPage.toString());

    const queryString = params.toString();
    const url = queryString ? `/madlibs?${queryString}` : '/madlibs';

    return api.get<MadLibListResponse>(url);
  },
};

/**
 * Hook to analyze a story for blanks
 */
export const useAnalyzeStory = () => {
  const queryClient = useQueryClient();
  const { setAnalysisResults, setAnalyzing } = useMadLibStore();

  return useMutation({
    mutationFn: ({ storyId, params }: { storyId: string; params?: StoryAnalysisRequest }) =>
      madlibApi.analyzeStory(storyId, params),
    onMutate: () => {
      setAnalyzing(true);
    },
    onSuccess: (results) => {
      setAnalysisResults(results);
      setAnalyzing(false);
    },
    onError: () => {
      setAnalyzing(false);
    },
  });
};

/**
 * Hook to create a mad lib
 */
export const useCreateMadLib = () => {
  const queryClient = useQueryClient();
  const { setCurrentMadLib, setSaving } = useMadLibStore();

  return useMutation({
    mutationFn: madlibApi.createMadLib,
    onMutate: () => {
      setSaving(true);
    },
    onSuccess: (madlib) => {
      setCurrentMadLib(madlib);
      queryClient.invalidateQueries({ queryKey: queryKeys.madLibs.all });
      setSaving(false);
    },
    onError: () => {
      setSaving(false);
    },
  });
};

/**
 * Hook to get a mad lib by ID
 */
export const useMadLib = (madlibId: string | null) => {
  const { setCurrentMadLib, setEditingBlanks } = useMadLibStore();

  return useQuery({
    queryKey: queryKeys.madLibs.detail(madlibId || ''),
    queryFn: () => madlibApi.getMadLib(madlibId!),
    enabled: !!madlibId,
    staleTime: 30 * 1000, // 30 seconds
    select: (data) => {
      setCurrentMadLib(data);
      if (data.blanks) {
        setEditingBlanks(data.blanks);
      }
      return data;
    },
  });
};

/**
 * Hook to update mad lib blanks
 */
export const useUpdateBlanks = () => {
  const queryClient = useQueryClient();
  const { setSaving } = useMadLibStore();

  return useMutation({
    mutationFn: ({ madlibId, data }: { madlibId: string; data: BlanksUpdateRequest }) =>
      madlibApi.updateBlanks(madlibId, data),
    onMutate: () => {
      setSaving(true);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.madLibs.detail(variables.madlibId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.madLibs.all });
      setSaving(false);
    },
    onError: () => {
      setSaving(false);
    },
  });
};

/**
 * Hook to submit a mad lib
 */
export const useSubmitMadLib = () => {
  const queryClient = useQueryClient();
  const { setCurrentMadLib, setSubmitting } = useMadLibStore();

  return useMutation({
    mutationFn: madlibApi.submitMadLib,
    onMutate: () => {
      setSubmitting(true);
    },
    onSuccess: (madlib) => {
      setCurrentMadLib(madlib);
      queryClient.invalidateQueries({ queryKey: queryKeys.madLibs.all });
      setSubmitting(false);
    },
    onError: () => {
      setSubmitting(false);
    },
  });
};

/**
 * Hook to list mad libs
 */
export const useMadLibs = (filters: MadLibFilters = {}) => {
  return useQuery({
    queryKey: [...queryKeys.madLibs.all, filters],
    queryFn: () => madlibApi.listMadLibs(filters),
    staleTime: 30 * 1000, // 30 seconds
  });
};

/**
 * Hook to get the most recent mad lib for the timeline display
 * Returns the most recently created/updated mad lib
 */
export const useMostRecentMadLib = () => {
  return useQuery({
    queryKey: [...queryKeys.madLibs.all, 'most-recent'],
    queryFn: async () => {
      const response = await madlibApi.listMadLibs({ perPage: 1 });
      return response.items?.[0] || null;
    },
    staleTime: 30 * 1000, // 30 seconds
  });
};
