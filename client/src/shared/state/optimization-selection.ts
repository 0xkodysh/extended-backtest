import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

type Params = Record<string, any> | null;

interface SelectionState {
  id: string | null;
  params: Params;
  setSelection: (id: string, params?: Record<string, any>) => void;
  clearSelection: () => void;
}

export const useOptimizationSelection = create<SelectionState>()(
  persist(
    (set) => ({
      id: null,
      params: null,
      setSelection: (id, params) => set({ id, params: params ?? null }),
      clearSelection: () => set({ id: null, params: null }),
    }),
    {
      name: "optimization-selection",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ id: state.id, params: state.params }),
    }
  )
);

// Optional convenience facade for non-hook usage
export const optimizationSelection = {
  setSelection: (id: string, params?: Record<string, any>) =>
    useOptimizationSelection.getState().setSelection(id, params),
  clearSelection: () => useOptimizationSelection.getState().clearSelection(),
  get: () => useOptimizationSelection.getState(),
};
