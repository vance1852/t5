import { create } from "zustand";

type ActiveTab = "charts" | "diagnostics" | "comparison" | "optimizer";

interface UIState {
  currentTimeIndex: number;
  isPlaying: boolean;
  playbackSpeed: number;
  activeTab: ActiveTab;
  hoveredSegment: number | null;
  setCurrentTimeIndex: (i: number) => void;
  setIsPlaying: (b: boolean) => void;
  setPlaybackSpeed: (s: number) => void;
  setActiveTab: (t: string) => void;
  setHoveredSegment: (s: number | null) => void;
}

export const useUIStore = create<UIState>((set) => ({
  currentTimeIndex: 0,
  isPlaying: false,
  playbackSpeed: 1,
  activeTab: "charts",
  hoveredSegment: null,
  setCurrentTimeIndex: (i) => set({ currentTimeIndex: i }),
  setIsPlaying: (b) => set({ isPlaying: b }),
  setPlaybackSpeed: (s) => set({ playbackSpeed: s }),
  setActiveTab: (t) => set({ activeTab: t as ActiveTab }),
  setHoveredSegment: (s) => set({ hoveredSegment: s }),
}));

export default useUIStore;
