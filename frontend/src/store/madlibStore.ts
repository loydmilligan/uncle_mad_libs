/**
 * MadLib Store
 * Zustand store for managing mad lib state during creation and editing
 */
import { create } from 'zustand';
import {
  MadLib,
  Blank,
  BlankSuggestion,
  StoryAnalysisResponse,
} from '../../../shared/types';

/**
 * MadLib store state interface
 */
export interface MadLibState {
  // Current mad lib being edited
  currentMadLib: MadLib | null;

  // Story analysis results
  analysisResults: StoryAnalysisResponse | null;

  // Selected blanks for creation
  selectedBlanks: BlankSuggestion[];

  // Blanks being edited
  editingBlanks: Blank[];

  // UI state
  isAnalyzing: boolean;
  isSaving: boolean;
  isSubmitting: boolean;

  // Actions
  setCurrentMadLib: (madLib: MadLib | null) => void;
  setAnalysisResults: (results: StoryAnalysisResponse | null) => void;
  setSelectedBlanks: (blanks: BlankSuggestion[]) => void;
  addSelectedBlank: (blank: BlankSuggestion) => void;
  removeSelectedBlank: (id: string) => void;
  toggleBlankSelection: (blank: BlankSuggestion) => void;
  clearSelectedBlanks: () => void;

  setEditingBlanks: (blanks: Blank[]) => void;
  updateEditingBlank: (blankId: string, updates: Partial<Blank>) => void;

  setAnalyzing: (isAnalyzing: boolean) => void;
  setSaving: (isSaving: boolean) => void;
  setSubmitting: (isSubmitting: boolean) => void;

  reset: () => void;
}

/**
 * Initial state
 */
const initialState = {
  currentMadLib: null,
  analysisResults: null,
  selectedBlanks: [],
  editingBlanks: [],
  isAnalyzing: false,
  isSaving: false,
  isSubmitting: false,
};

/**
 * MadLib Zustand store
 */
export const useMadLibStore = create<MadLibState>((set) => ({
  ...initialState,

  setCurrentMadLib: (madLib) =>
    set({ currentMadLib: madLib }),

  setAnalysisResults: (results) =>
    set({ analysisResults: results }),

  setSelectedBlanks: (blanks) =>
    set({ selectedBlanks: blanks }),

  addSelectedBlank: (blank) =>
    set((state) => ({
      selectedBlanks: [...state.selectedBlanks, blank],
    })),

  removeSelectedBlank: (id) =>
    set((state) => ({
      selectedBlanks: state.selectedBlanks.filter(
        (b) => b.id !== id
      ),
    })),

  toggleBlankSelection: (blank) =>
    set((state) => {
      // Use unique ID instead of position for reliable selection
      const isSelected = state.selectedBlanks.some(
        (b) => b.id === blank.id
      );

      if (isSelected) {
        return {
          selectedBlanks: state.selectedBlanks.filter(
            (b) => b.id !== blank.id
          ),
        };
      } else {
        return {
          selectedBlanks: [...state.selectedBlanks, blank],
        };
      }
    }),

  clearSelectedBlanks: () =>
    set({ selectedBlanks: [] }),

  setEditingBlanks: (blanks) =>
    set({ editingBlanks: blanks }),

  updateEditingBlank: (blankId, updates) =>
    set((state) => ({
      editingBlanks: state.editingBlanks.map((blank) =>
        blank.id === blankId ? { ...blank, ...updates } : blank
      ),
    })),

  setAnalyzing: (isAnalyzing) =>
    set({ isAnalyzing }),

  setSaving: (isSaving) =>
    set({ isSaving }),

  setSubmitting: (isSubmitting) =>
    set({ isSubmitting }),

  reset: () =>
    set(initialState),
}));
