import { create } from "zustand";
import type { SimResult } from "@/types/simulation";

interface ResultState {
  currentResult: SimResult | null;
  baselineResult: SimResult | null;
  isSimulating: boolean;
  setCurrentResult: (r: SimResult | null) => void;
  saveAsBaseline: () => void;
  clearBaseline: () => void;
  setIsSimulating: (b: boolean) => void;
}

export const useResultStore = create<ResultState>((set, get) => ({
  currentResult: null,
  baselineResult: null,
  isSimulating: false,
  setCurrentResult: (r) => set({ currentResult: r }),
  saveAsBaseline: () => set({ baselineResult: get().currentResult }),
  clearBaseline: () => set({ baselineResult: null }),
  setIsSimulating: (b) => set({ isSimulating: b }),
}));

export default useResultStore;
