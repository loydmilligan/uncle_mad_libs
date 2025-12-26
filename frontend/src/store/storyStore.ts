/**
 * Story Store
 * Manages story state using Zustand
 */
import { create } from 'zustand';
import { Story, StoryElements, ChatMessage } from '../../../shared/types';

export interface StoryState {
  // Current story being edited/created
  currentStory: Story | null;

  // Chat session
  chatSessionId: string | null;
  chatMessages: ChatMessage[];

  // UI state
  isGenerating: boolean;
  isSaving: boolean;

  // Actions
  setCurrentStory: (story: Story | null) => void;
  updateStoryField: (field: keyof Story, value: any) => void;
  updateStoryElements: (elements: Partial<StoryElements>) => void;

  // Chat actions
  setChatSessionId: (sessionId: string | null) => void;
  addChatMessage: (message: ChatMessage) => void;
  setChatMessages: (messages: ChatMessage[]) => void;
  clearChat: () => void;

  // Loading states
  setGenerating: (generating: boolean) => void;
  setSaving: (saving: boolean) => void;

  // Reset
  reset: () => void;
}

export const useStoryStore = create<StoryState>((set) => ({
  // Initial state
  currentStory: null,
  chatSessionId: null,
  chatMessages: [],
  isGenerating: false,
  isSaving: false,

  // Story actions
  setCurrentStory: (story) => set({ currentStory: story }),

  updateStoryField: (field, value) =>
    set((state) => ({
      currentStory: state.currentStory
        ? { ...state.currentStory, [field]: value }
        : null,
    })),

  updateStoryElements: (elements) =>
    set((state) => ({
      currentStory: state.currentStory
        ? {
            ...state.currentStory,
            storyElements: {
              ...state.currentStory.storyElements,
              ...elements,
            },
          }
        : null,
    })),

  // Chat actions
  setChatSessionId: (sessionId) => set({ chatSessionId: sessionId }),

  addChatMessage: (message) =>
    set((state) => ({
      chatMessages: [...state.chatMessages, message],
    })),

  setChatMessages: (messages) => set({ chatMessages: messages }),

  clearChat: () => set({ chatMessages: [], chatSessionId: null }),

  // Loading states
  setGenerating: (generating) => set({ isGenerating: generating }),
  setSaving: (saving) => set({ isSaving: saving }),

  // Reset
  reset: () =>
    set({
      currentStory: null,
      chatSessionId: null,
      chatMessages: [],
      isGenerating: false,
      isSaving: false,
    }),
}));
