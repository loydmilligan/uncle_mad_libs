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
};

/**
 * Hook to send a chat message
 */
export const useSendChatMessage = () => {
  const {
    setChatSessionId,
    addChatMessage,
    setGenerating,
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
