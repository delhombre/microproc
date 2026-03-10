import type { StateCreator } from "zustand";
import {
  type ProcessorState,
  RegisterId,
  createInitialProcessorState,
} from "../../domain/types";
import { clampWord } from "../../domain/word";
import type { SimulatorStore } from "../use-simulator-store";

export interface ProcessorSlice {
  processor: ProcessorState;

  setRegister: (id: RegisterId, value: number) => void;
}

export const createProcessorSlice: StateCreator<
  SimulatorStore,
  [],
  [],
  ProcessorSlice
> = (set, get) => ({
  processor: createInitialProcessorState(),

  setRegister: (id, value) => {
    if (id === RegisterId.ONE) return;
    set({
      processor: {
        ...get().processor,
        registers: {
          ...get().processor.registers,
          [id]: clampWord(value),
        },
      },
    });
  },
});
