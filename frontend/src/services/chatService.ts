/**
 * Chat API Service
 * Handles AI chat for story creation
 */
import { useMutation, useQuery } from '@tanstack/react-query';
import {
  ChatMessageRequest,
  ChatMessageResponse,
  ChatHistoryResponse,
  ChatMessage,
} from '../../../shared/types';
import api from './api';
import { queryKeys } from './queryClient';
import { useStoryStore } from '../store/storyStore';

/**
 * Chat API endpoints
 */
export const chatApi = {
  /**
   * Send a chat message
   */
  sendMessage: async (data: ChatMessageRequest): Promise<ChatMessageResponse> => {
    return api.post<ChatMessageResponse>('/chat/stories', data);
  },

  /**
   * Get chat history
   */
  getChatHistory: async (sessionId: string): Promise<ChatHistoryResponse> => {
    return api.get<ChatHistoryResponse>(`/chat/stories/${sessionId}/messages`);
  },

  /**
   * Delete a chat session
   */
  deleteSession: async (sessionId: string): Promise<void> => {
    return api.delete(`/chat/stories/${sessionId}`);
  },

  /**
   * Regenerate story with updated metadata
   */
  regenerateStory: async (data: {
    storyId: string;
    storyText: string;
    metadata: Record<string, any>;
    changedFields: string[];
  }): Promise<{ storyText: string }> => {
    return api.post<{ storyText: string }>('/chat/stories/regenerate', data);
  },

  /**
   * Regenerate a single metadata field using AI
   */
  regenerateField: async (data: {
    storyText: string;
    fieldName: string;
    currentMetadata: Record<string, any>;
  }): Promise<{ fieldName: string; value: any }> => {
    return api.post<{ fieldName: string; value: any }>('/chat/stories/regenerate-field', data);
  },
};

/**
 * Hook to send a chat message
 */
export const useSendChatMessage = () => {
  const {
    setChatSessionId,
    addChatMessage,
    setGenerating,
    setCurrentStory,
  } = useStoryStore();

  return useMutation({
    mutationFn: chatApi.sendMessage,
    onMutate: (data) => {
      // Add user message immediately
      const userMessage: ChatMessage = {
        role: 'user',
        content: data.message,
        timestamp: new Date().toISOString(),
      };
      addChatMessage(userMessage);
      setGenerating(true);
    },
    onSuccess: (response) => {
      // Update session ID if new
      setChatSessionId(response.sessionId);

      // Add AI response
      const aiMessage: ChatMessage = {
        role: 'assistant',
        content: response.message,
        timestamp: new Date().toISOString(),
      };
      addChatMessage(aiMessage);
      setGenerating(false);

      // Handle story extraction if metadata is present
      if (response.metadata && response.metadata.story_elements) {
        const elements = response.metadata.story_elements;

        // Create a story object from extracted elements
        const story: any = {
          title: elements.title || 'Untitled Story',
          storyText: response.metadata.story_text || '',
          storyElements: {
            characters: elements.characters || [],
            setting: elements.setting || { time: '', place: '', atmosphere: '' },
            plot: elements.plot || { beginning: '', middle: '', end: '' },
            moral: elements.moral || '',
            style: elements.style || '',
            themes: elements.themes || [],
          },
          storyType: 'fairy_tale', // Default, will be updated
          status: 'draft',
        };

        setCurrentStory(story);
      }
    },
    onError: () => {
      setGenerating(false);
    },
  });
};

/**
 * Hook to get chat history
 */
export const useChatHistory = (sessionId: string | null) => {
  const setChatMessages = useStoryStore((state) => state.setChatMessages);

  return useQuery({
    queryKey: queryKeys.stories.detail(sessionId || ''),
    queryFn: () => chatApi.getChatHistory(sessionId!),
    enabled: !!sessionId,
    staleTime: 60 * 1000, // 1 minute
    select: (data) => {
      setChatMessages(data.messages);
      return data;
    },
  });
};

/**
 * Hook to delete a chat session
 */
export const useDeleteChatSession = () => {
  const { clearChat } = useStoryStore();

  return useMutation({
    mutationFn: chatApi.deleteSession,
    onSuccess: () => {
      clearChat();
    },
  });
};

/**
 * Hook to regenerate story with updated metadata
 */
export const useRegenerateStory = () => {
  const setCurrentStory = useStoryStore((state) => state.setCurrentStory);

  return useMutation({
    mutationFn: chatApi.regenerateStory,
    onSuccess: (response) => {
      // Get latest state to avoid stale closure
      const currentStory = useStoryStore.getState().currentStory;
      if (currentStory) {
        setCurrentStory({
          ...currentStory,
          storyText: response.storyText,
        });
      }
    },
  });
};

/**
 * Hook to regenerate a single metadata field
 */
export const useRegenerateField = () => {
  const setCurrentStory = useStoryStore((state) => state.setCurrentStory);

  return useMutation({
    mutationFn: chatApi.regenerateField,
    onSuccess: (response) => {
      // Get latest state to avoid stale closure
      const currentStory = useStoryStore.getState().currentStory;
      if (currentStory && currentStory.storyElements) {
        const { fieldName, value } = response;
        setCurrentStory({
          ...currentStory,
          storyElements: {
            ...currentStory.storyElements,
            [fieldName]: value,
          },
        });
      }
    },
  });
};
