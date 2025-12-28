/**
 * Storybook Store
 * Manages storybook assembly state using Zustand
 */
import { create } from 'zustand';
import {
  StoryBook,
  StoryBookAsset,
  TimelineData,
  StoryBookStatus,
  NarrationType,
} from '../../../shared/types';

export interface StorybookState {
  // Current storybook being assembled
  currentStorybook: StoryBook | null;

  // Assets
  assets: StoryBookAsset[];
  selectedAssetId: string | null;

  // Timeline editing
  timeline: TimelineData | null;
  isEditingTimeline: boolean;

  // UI state
  isGeneratingImage: boolean;
  isUploadingNarration: boolean;
  isPublishing: boolean;

  // Preview
  isPreviewMode: boolean;
  currentPreviewPosition: number; // seconds

  // Actions - Storybook
  setCurrentStorybook: (storybook: StoryBook | null) => void;
  updateStorybookField: (field: keyof StoryBook, value: any) => void;

  // Actions - Assets
  setAssets: (assets: StoryBookAsset[]) => void;
  addAsset: (asset: StoryBookAsset) => void;
  updateAsset: (assetId: string, updates: Partial<StoryBookAsset>) => void;
  removeAsset: (assetId: string) => void;
  reorderAssets: (fromIndex: number, toIndex: number) => void;
  selectAsset: (assetId: string | null) => void;

  // Actions - Timeline
  setTimeline: (timeline: TimelineData | null) => void;
  updateTimeline: (timeline: Partial<TimelineData>) => void;
  setEditingTimeline: (editing: boolean) => void;

  // Actions - Narration
  setNarration: (url: string, duration: number, type: NarrationType) => void;

  // Actions - Loading states
  setGeneratingImage: (generating: boolean) => void;
  setUploadingNarration: (uploading: boolean) => void;
  setPublishing: (publishing: boolean) => void;

  // Actions - Preview
  setPreviewMode: (preview: boolean) => void;
  setPreviewPosition: (position: number) => void;

  // Reset
  reset: () => void;
}

export const useStorybookStore = create<StorybookState>((set) => ({
  // Initial state
  currentStorybook: null,
  assets: [],
  selectedAssetId: null,
  timeline: null,
  isEditingTimeline: false,
  isGeneratingImage: false,
  isUploadingNarration: false,
  isPublishing: false,
  isPreviewMode: false,
  currentPreviewPosition: 0,

  // Storybook actions
  setCurrentStorybook: (storybook) =>
    set({
      currentStorybook: storybook,
      assets: storybook?.assets || [],
      timeline: storybook?.timeline || null,
    }),

  updateStorybookField: (field, value) =>
    set((state) => ({
      currentStorybook: state.currentStorybook
        ? { ...state.currentStorybook, [field]: value }
        : null,
    })),

  // Asset actions
  setAssets: (assets) => set({ assets }),

  addAsset: (asset) =>
    set((state) => ({
      assets: [...state.assets, asset].sort((a, b) => a.position - b.position),
    })),

  updateAsset: (assetId, updates) =>
    set((state) => ({
      assets: state.assets.map((asset) =>
        asset.id === assetId ? { ...asset, ...updates } : asset
      ),
    })),

  removeAsset: (assetId) =>
    set((state) => ({
      assets: state.assets.filter((asset) => asset.id !== assetId),
      selectedAssetId:
        state.selectedAssetId === assetId ? null : state.selectedAssetId,
    })),

  reorderAssets: (fromIndex, toIndex) =>
    set((state) => {
      const newAssets = [...state.assets];
      const [removed] = newAssets.splice(fromIndex, 1);
      newAssets.splice(toIndex, 0, removed);

      // Update positions
      return {
        assets: newAssets.map((asset, index) => ({
          ...asset,
          position: index,
        })),
      };
    }),

  selectAsset: (assetId) => set({ selectedAssetId: assetId }),

  // Timeline actions
  setTimeline: (timeline) => set({ timeline }),

  updateTimeline: (updates) =>
    set((state) => ({
      timeline: state.timeline ? { ...state.timeline, ...updates } : null,
    })),

  setEditingTimeline: (editing) => set({ isEditingTimeline: editing }),

  // Narration actions
  setNarration: (url, duration, type) =>
    set((state) => ({
      currentStorybook: state.currentStorybook
        ? {
            ...state.currentStorybook,
            narration_url: url,
            narration_duration: duration,
            narration_type: type,
          }
        : null,
    })),

  // Loading state actions
  setGeneratingImage: (generating) => set({ isGeneratingImage: generating }),

  setUploadingNarration: (uploading) =>
    set({ isUploadingNarration: uploading }),

  setPublishing: (publishing) => set({ isPublishing: publishing }),

  // Preview actions
  setPreviewMode: (preview) =>
    set({
      isPreviewMode: preview,
      currentPreviewPosition: preview ? 0 : 0,
    }),

  setPreviewPosition: (position) => set({ currentPreviewPosition: position }),

  // Reset
  reset: () =>
    set({
      currentStorybook: null,
      assets: [],
      selectedAssetId: null,
      timeline: null,
      isEditingTimeline: false,
      isGeneratingImage: false,
      isUploadingNarration: false,
      isPublishing: false,
      isPreviewMode: false,
      currentPreviewPosition: 0,
    }),
}));
