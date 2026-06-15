import { create } from "zustand";
import type {
  SimConfig,
  BottleneckConfig,
  AidStationConfig,
} from "@/types/simulation";

const defaultConfig: SimConfig = {
  runnerCount: 40000,
  waveCount: 8,
  waveIntervalSec: 180,
  timeStepSec: 10,
  bottlenecks: [
    { km: 5, type: "narrow_bridge" },
    { km: 18, type: "turnaround" },
    { km: 25, type: "uphill" },
    { km: 35, type: "narrow_bridge" },
  ],
  aidStations: [
    { km: 5 },
    { km: 10 },
    { km: 15 },
    { km: 21 },
    { km: 25 },
    { km: 30 },
    { km: 35 },
    { km: 40 },
  ],
};

interface ConfigState {
  config: SimConfig;
  setConfig: (partial: Partial<SimConfig>) => void;
  setRunnerCount: (n: number) => void;
  setWaveCount: (n: number) => void;
  setWaveInterval: (s: number) => void;
  addBottleneck: (b: BottleneckConfig) => void;
  removeBottleneck: (index: number) => void;
  updateBottleneck: (index: number, b: Partial<BottleneckConfig>) => void;
  addAidStation: (a: AidStationConfig) => void;
  removeAidStation: (index: number) => void;
  updateAidStation: (index: number, a: Partial<AidStationConfig>) => void;
  resetToDefault: () => void;
}

export const useConfigStore = create<ConfigState>((set) => ({
  config: defaultConfig,
  setConfig: (partial) =>
    set((state) => ({ config: { ...state.config, ...partial } })),
  setRunnerCount: (n) =>
    set((state) => ({ config: { ...state.config, runnerCount: n } })),
  setWaveCount: (n) =>
    set((state) => ({ config: { ...state.config, waveCount: n } })),
  setWaveInterval: (s) =>
    set((state) => ({ config: { ...state.config, waveIntervalSec: s } })),
  addBottleneck: (b) =>
    set((state) => ({
      config: {
        ...state.config,
        bottlenecks: [...state.config.bottlenecks, b],
      },
    })),
  removeBottleneck: (index) =>
    set((state) => ({
      config: {
        ...state.config,
        bottlenecks: state.config.bottlenecks.filter((_, i) => i !== index),
      },
    })),
  updateBottleneck: (index, b) =>
    set((state) => ({
      config: {
        ...state.config,
        bottlenecks: state.config.bottlenecks.map((item, i) =>
          i === index ? { ...item, ...b } : item,
        ),
      },
    })),
  addAidStation: (a) =>
    set((state) => ({
      config: {
        ...state.config,
        aidStations: [...state.config.aidStations, a],
      },
    })),
  removeAidStation: (index) =>
    set((state) => ({
      config: {
        ...state.config,
        aidStations: state.config.aidStations.filter((_, i) => i !== index),
      },
    })),
  updateAidStation: (index, a) =>
    set((state) => ({
      config: {
        ...state.config,
        aidStations: state.config.aidStations.map((item, i) =>
          i === index ? { ...item, ...a } : item,
        ),
      },
    })),
  resetToDefault: () =>
    set({
      config: {
        ...defaultConfig,
        bottlenecks: [...defaultConfig.bottlenecks],
        aidStations: [...defaultConfig.aidStations],
      },
    }),
}));

export default useConfigStore;
