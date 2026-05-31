import { create } from 'zustand';
import {
  Obstacle,
  Source,
  SimulationSettings,
  SimulationResult,
  VisualizationMode,
  PlacementMode,
  DEFAULT_SETTINGS,
} from '../types';

interface SimulationState {
  settings: SimulationSettings;
  obstacles: Obstacle[];
  sources: Source[];
  result: SimulationResult | null;
  isRunning: boolean;
  currentStep: number;
  vizMode: VisualizationMode;
  showVectors: boolean;
  placementMode: PlacementMode;
  selectedItemId: string | null;
  fileName: string;
  isDirty: boolean;
  isConnected: boolean;

  setSettings: (s: Partial<SimulationSettings>) => void;
  addObstacle: (o: Obstacle) => void;
  removeObstacle: (id: string) => void;
  updateObstacle: (id: string, updates: Partial<Obstacle>) => void;
  addSource: (s: Source) => void;
  removeSource: (id: string) => void;
  updateSource: (id: string, updates: Partial<Source>) => void;
  setResult: (r: SimulationResult | null) => void;
  setRunning: (v: boolean) => void;
  setCurrentStep: (n: number) => void;
  setVizMode: (m: VisualizationMode) => void;
  setShowVectors: (v: boolean) => void;
  setPlacementMode: (m: PlacementMode) => void;
  setSelectedItemId: (id: string | null) => void;
  setFileName: (n: string) => void;
  setIsDirty: (v: boolean) => void;
  setIsConnected: (v: boolean) => void;
  reset: () => void;
  loadConfig: (config: any) => void;
}

export const useSimulationStore = create<SimulationState>((set) => ({
  settings: { ...DEFAULT_SETTINGS },
  obstacles: [],
  sources: [],
  result: null,
  isRunning: false,
  currentStep: 0,
  vizMode: 'temperature',
  showVectors: true,
  placementMode: 'select',
  selectedItemId: null,
  fileName: 'untitled',
  isDirty: false,
  isConnected: false,

  setSettings: (s) => set((state) => ({ settings: { ...state.settings, ...s }, isDirty: true })),
  addObstacle: (o) => set((state) => ({ obstacles: [...state.obstacles, o], isDirty: true })),
  removeObstacle: (id) => set((state) => ({
    obstacles: state.obstacles.filter((o) => o.id !== id), isDirty: true,
  })),
  updateObstacle: (id, updates) => set((state) => ({
    obstacles: state.obstacles.map((o) => (o.id === id ? { ...o, ...updates } : o)),
    isDirty: true,
  })),
  addSource: (s) => set((state) => ({ sources: [...state.sources, s], isDirty: true })),
  removeSource: (id) => set((state) => ({
    sources: state.sources.filter((s) => s.id !== id), isDirty: true,
  })),
  updateSource: (id, updates) => set((state) => ({
    sources: state.sources.map((s) => (s.id === id ? { ...s, ...updates } : s)),
    isDirty: true,
  })),
  setResult: (r) => set({ result: r }),
  setRunning: (v) => set({ isRunning: v }),
  setCurrentStep: (n) => set({ currentStep: n }),
  setVizMode: (m) => set({ vizMode: m }),
  setShowVectors: (v) => set({ showVectors: v }),
  setPlacementMode: (m) => set({ placementMode: m }),
  setSelectedItemId: (id) => set({ selectedItemId: id }),
  setFileName: (n) => set({ fileName: n }),
  setIsDirty: (v) => set({ isDirty: v }),
  setIsConnected: (v) => set({ isConnected: v }),
  reset: () => set({
    settings: { ...DEFAULT_SETTINGS },
    obstacles: [],
    sources: [],
    result: null,
    isRunning: false,
    currentStep: 0,
    selectedItemId: null,
    isDirty: false,
  }),
  loadConfig: (config) => set({
    settings: {
      nx: config.nx ?? 100,
      ny: config.ny ?? 100,
      viscosity: config.viscosity ?? 0.02,
      tau: config.tau ?? null,
      thermalDiffusivity: config.thermal_diffusivity ?? 0.01,
      ambientTemperature: config.ambient_temperature ?? 25.0,
      stepsPerFrame: config.steps_per_frame ?? 10,
    },
    obstacles: config.obstacles ?? [],
    sources: config.sources ?? [],
    result: null,
    currentStep: 0,
    isDirty: false,
  }),
}));
