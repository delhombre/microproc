import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createUISlice, type UISlice } from "./slices/ui-slice";
import { createHistorySlice, type HistorySlice } from "./slices/history-slice";
import { createMemorySlice, type MemorySlice } from "./slices/memory-slice";
import {
  createProcessorSlice,
  type ProcessorSlice,
} from "./slices/processor-slice";
import {
  createExecutionSlice,
  type ExecutionSlice,
} from "./slices/execution-slice";

export type SimulatorStore = UISlice &
  HistorySlice &
  MemorySlice &
  ProcessorSlice &
  ExecutionSlice;

export type { ExecutionSpeed } from "./slices/ui-slice";

export const useSimulatorStore = create<SimulatorStore>()(
  persist(
    (...a) => ({
      ...createUISlice(...a),
      ...createHistorySlice(...a),
      ...createMemorySlice(...a),
      ...createProcessorSlice(...a),
      ...createExecutionSlice(...a),
    }),
    {
      name: "microproc-state",
      partialize: (state) => ({
        microMemory: state.microMemory,
        mainMemory: state.mainMemory,
      }),
    },
  ),
);
