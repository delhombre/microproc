import type { StateCreator } from "zustand";
import type { SimulatorStore } from "../use-simulator-store";

export type ExecutionSpeed = "slow" | "normal" | "fast";

export interface UISlice {
  activeTab: "micro" | "main";
  didacMode: boolean;
  speed: ExecutionSpeed;

  setActiveTab: (tab: "micro" | "main") => void;
  setSpeed: (speed: ExecutionSpeed) => void;
  toggleDidacMode: () => void;
}

export const createUISlice: StateCreator<SimulatorStore, [], [], UISlice> = (
  set,
  get,
) => ({
  activeTab: "micro",
  didacMode: false,
  speed: "normal",

  setActiveTab: (tab) => set({ activeTab: tab }),
  setSpeed: (speed) => {
    set({ speed });
    if (get().running) {
      get().pause();
      get().run();
    }
  },
  toggleDidacMode: () => set({ didacMode: !get().didacMode }),
});
