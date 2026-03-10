import type { StateCreator } from "zustand";
import type { MicroInstruction } from "../../domain/types";
import { clampWord } from "../../domain/word";
import { SAMPLE_MICRO_MEMORY, SAMPLE_MAIN_MEMORY } from "../../domain/samples";
import type { SimulatorStore } from "../use-simulator-store";

export interface MemorySlice {
  microMemory: MicroInstruction[];
  mainMemory: number[];

  setMicroInstruction: (address: number, instr: MicroInstruction) => void;
  setMainMemoryWord: (address: number, value: number) => void;
  loadMicroMemory: (memory: MicroInstruction[]) => void;
  loadMainMemory: (memory: number[]) => void;
}

export const createMemorySlice: StateCreator<
  SimulatorStore,
  [],
  [],
  MemorySlice
> = (set, get) => ({
  microMemory: SAMPLE_MICRO_MEMORY,
  mainMemory: SAMPLE_MAIN_MEMORY,

  setMicroInstruction: (address, instr) => {
    const mem = [...get().microMemory];
    mem[address] = instr;
    set({ microMemory: mem });
  },

  setMainMemoryWord: (address, value) => {
    const mem = [...get().mainMemory];
    while (mem.length <= address) mem.push(0);
    mem[address] = clampWord(value);
    set({ mainMemory: mem });
  },

  loadMicroMemory: (memory) => set({ microMemory: memory }),
  loadMainMemory: (memory) => set({ mainMemory: memory }),
});
