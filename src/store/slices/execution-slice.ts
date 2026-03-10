import type { StateCreator } from "zustand";
import { Phase, RegisterId, createInitialProcessorState } from "../../domain/types";
import {
  fetchPhase,
  decodePhase,
  executePhase,
  memoryPhase,
  advancePhase,
  executeMicroInstruction,
} from "../../domain/execution-engine";
import type { SimulatorStore } from "../use-simulator-store";
import type { ExecutionSpeed } from "./ui-slice";

const SPEED_MS: Record<ExecutionSpeed, number> = {
  slow: 500,
  normal: 150,
  fast: 20,
};

let runInterval: ReturnType<typeof setInterval> | null = null;

export interface ExecutionSlice {
  running: boolean;
  cycleCount: number;

  stepPhase: () => void;
  stepMicroInstruction: () => void;
  stepMacroInstruction: () => void;
  run: () => void;
  pause: () => void;
  reset: () => void;
}

export const createExecutionSlice: StateCreator<
  SimulatorStore,
  [],
  [],
  ExecutionSlice
> = (set, get) => ({
  running: false,
  cycleCount: 0,

  stepPhase: () => {
    const { processor, microMemory, mainMemory } = get();
    if (processor.halted) return;

    get().pushSnapshot();

    let newState = processor;
    let newMainMemory = mainMemory;

    switch (processor.currentPhase) {
      case Phase.FETCH:
        newState = fetchPhase(processor, microMemory);
        break;
      case Phase.DECODE:
        newState = decodePhase(processor);
        break;
      case Phase.EXECUTE:
        newState = executePhase(processor);
        break;
      case Phase.MEMORY: {
        const result = memoryPhase(processor, mainMemory);
        newState = result.state;
        newMainMemory = result.mainMemory;
        break;
      }
      case Phase.ADVANCE:
        newState = advancePhase(processor);
        break;
    }

    set({ processor: newState, mainMemory: newMainMemory });
  },

  stepMicroInstruction: () => {
    const { processor, microMemory, mainMemory } = get();
    if (processor.halted) return;

    get().pushSnapshot();

    let s = processor;
    let mem = mainMemory;

    if (s.currentPhase !== Phase.FETCH) {
      while (s.currentPhase !== Phase.FETCH) {
        switch (s.currentPhase) {
          case Phase.DECODE:
            s = decodePhase(s);
            break;
          case Phase.EXECUTE:
            s = executePhase(s);
            break;
          case Phase.MEMORY: {
            const r = memoryPhase(s, mem);
            s = r.state;
            mem = r.mainMemory;
            break;
          }
          case Phase.ADVANCE:
            s = advancePhase(s);
            break;
          default:
            s = { ...s, currentPhase: Phase.FETCH };
        }
      }
    }

    const result = executeMicroInstruction(s, microMemory, mem);

    set({
      processor: result.state,
      mainMemory: result.mainMemory,
      cycleCount: get().cycleCount + 1,
    });
  },

  stepMacroInstruction: () => {
    const { processor, microMemory, mainMemory } = get();
    if (processor.halted) return;

    get().pushSnapshot();

    let s = processor;
    let mem = mainMemory;
    let cycles = 0;
    const MAX_CYCLES = 1000;

    do {
      const result = executeMicroInstruction(s, microMemory, mem);
      s = result.state;
      mem = result.mainMemory;
      cycles++;
    } while (
      s.registers[RegisterId.MPC] !== 0 &&
      !s.halted &&
      cycles < MAX_CYCLES
    );

    set({
      processor: s,
      mainMemory: mem,
      cycleCount: get().cycleCount + cycles,
    });
  },

  run: () => {
    if (get().running) return;

    set({ running: true });

    runInterval = setInterval(() => {
      const { processor, running } = get();
      if (!running || processor.halted) {
        get().pause();
        return;
      }
      get().stepMicroInstruction();
    }, SPEED_MS[get().speed]);
  },

  pause: () => {
    if (runInterval) {
      clearInterval(runInterval);
      runInterval = null;
    }
    set({ running: false });
  },

  reset: () => {
    get().pause();
    set({
      processor: createInitialProcessorState(),
      cycleCount: 0,
      history: [],
      historyIndex: -1,
    });
  },
});
