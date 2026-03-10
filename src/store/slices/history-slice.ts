import type { StateCreator } from "zustand";
import type { ProcessorState } from "../../domain/types";
import type { SimulatorStore } from "../use-simulator-store";

export interface HistoryEntry {
  processor: ProcessorState;
  mainMemory: number[];
}

const MAX_HISTORY = 200;

export interface HistorySlice {
  history: HistoryEntry[];
  historyIndex: number;

  pushSnapshot: () => void;
  undo: () => void;
}

export const createHistorySlice: StateCreator<
  SimulatorStore,
  [],
  [],
  HistorySlice
> = (set, get) => ({
  history: [],
  historyIndex: -1,

  pushSnapshot: () => {
    const { processor, mainMemory, history, historyIndex } = get();
    const entry: HistoryEntry = { processor, mainMemory };
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(entry);
    if (newHistory.length > MAX_HISTORY) newHistory.shift();
    set({ history: newHistory, historyIndex: newHistory.length - 1 });
  },

  undo: () => {
    const { history, historyIndex } = get();
    if (historyIndex < 0) return;
    const entry = history[historyIndex];
    set({
      processor: entry.processor,
      mainMemory: entry.mainMemory,
      historyIndex: historyIndex - 1,
    });
  },
});
