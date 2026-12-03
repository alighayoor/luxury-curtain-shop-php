import { create } from "zustand";

export type SceneContextStatus = "ready" | "lost" | "restored";

interface SceneState {
  selectedCurtainId: string | null;
  contextStatus: SceneContextStatus;
  setSelectedCurtain: (id: string | null) => void;
  setContextStatus: (status: SceneContextStatus) => void;
}

export const useSceneStore = create<SceneState>()((set) => ({
  selectedCurtainId: null,
  contextStatus: "ready",
  setSelectedCurtain: (selectedCurtainId) => set({ selectedCurtainId }),
  setContextStatus: (contextStatus) => set({ contextStatus }),
}));
