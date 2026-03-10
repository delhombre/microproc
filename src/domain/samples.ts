import {
  type MicroInstruction,
  RegisterId,
  ALUOperation,
  BranchType,
  EMPTY_MICRO_INSTRUCTION,
  MICRO_MEMORY_SIZE,
} from "./types";

/**
 * Sample microprogram: counts from 1 to 5 in register A.
 *
 * Address 0: ONE → Bus A, PASS_A → A         (A = 1)
 * Address 1: A → Bus A, ONE → Bus B, ADD → A (A = A + 1)
 * Address 2: A → Bus A, PASS_A → MAR         (MAR = A, for display)
 * Address 3: Branch to 1 if A != 5            (loop)
 *
 * This demonstrates: register loading, ALU addition, branching.
 */
function createCounterProgram(): MicroInstruction[] {
  const mem: MicroInstruction[] = Array(MICRO_MEMORY_SIZE)
    .fill(null)
    .map(() => ({ ...EMPTY_MICRO_INSTRUCTION }));

  // 0: A = 1 (load ONE into A)
  mem[0] = {
    busASource: RegisterId.ONE,
    busBSource: null,
    busCDest: RegisterId.A,
    aluOp: ALUOperation.PASS_A,
    memRead: false,
    memWrite: false,
    nextAddress: 1,
    branchType: BranchType.JUMP,
  };

  // 1: B = 5 (load 5 into B via ONE + incrementing)
  // Actually, let's keep it simple: A = A + 1 each cycle
  mem[1] = {
    busASource: RegisterId.A,
    busBSource: RegisterId.ONE,
    busCDest: RegisterId.A,
    aluOp: ALUOperation.ADD,
    memRead: false,
    memWrite: false,
    nextAddress: 2,
    branchType: BranchType.JUMP,
  };

  // 2: Copy A to MAR (visual feedback in special registers)
  mem[2] = {
    busASource: RegisterId.A,
    busBSource: null,
    busCDest: RegisterId.MAR,
    aluOp: ALUOperation.PASS_A,
    memRead: false,
    memWrite: false,
    nextAddress: 3,
    branchType: BranchType.JUMP,
  };

  // 3: Copy A to MDR
  mem[3] = {
    busASource: RegisterId.A,
    busBSource: null,
    busCDest: RegisterId.MDR,
    aluOp: ALUOperation.PASS_A,
    memRead: false,
    memWrite: false,
    nextAddress: 1,
    branchType: BranchType.JUMP, // Loop back to increment
  };

  return mem;
}

/**
 * Sample main memory with a few values for demonstration.
 */
function createSampleMainMemory(): number[] {
  const mem = Array(256).fill(0);
  // Some sample data at various addresses
  mem[0] = 0x100a; // LOAD 10
  mem[1] = 0x200b; // STORE 11
  mem[2] = 0x3005; // ADD 5
  mem[3] = 0xb000; // STOP
  mem[10] = 42;
  mem[11] = 0;
  return mem;
}

/**
 * Memory copy: copies mainMemory[0] to mainMemory[1].
 *
 * 0: MAR = 0 (A starts at 0, PASS_A → MAR)
 * 1: memRead → MDR = mainMemory[MAR]
 * 2: MAR = MAR + ONE (MAR = 1)
 * 3: memWrite → mainMemory[MAR] = MDR
 */
function createMemoryCopyProgram(): MicroInstruction[] {
  const mem: MicroInstruction[] = Array(MICRO_MEMORY_SIZE)
    .fill(null)
    .map(() => ({ ...EMPTY_MICRO_INSTRUCTION }));

  // 0: MAR = A (A defaults to 0)
  mem[0] = {
    busASource: RegisterId.A,
    busBSource: null,
    busCDest: RegisterId.MAR,
    aluOp: ALUOperation.PASS_A,
    memRead: false,
    memWrite: false,
    nextAddress: 1,
    branchType: BranchType.JUMP,
  };

  // 1: Read memory → MDR = mainMemory[0]
  mem[1] = {
    busASource: null,
    busBSource: null,
    busCDest: null,
    aluOp: ALUOperation.PASS_A,
    memRead: true,
    memWrite: false,
    nextAddress: 2,
    branchType: BranchType.JUMP,
  };

  // 2: MAR = MAR + ONE → MAR = 1
  mem[2] = {
    busASource: RegisterId.MAR,
    busBSource: RegisterId.ONE,
    busCDest: RegisterId.MAR,
    aluOp: ALUOperation.ADD,
    memRead: false,
    memWrite: false,
    nextAddress: 3,
    branchType: BranchType.JUMP,
  };

  // 3: Write MDR to mainMemory[1]
  mem[3] = {
    busASource: null,
    busBSource: null,
    busCDest: null,
    aluOp: ALUOperation.PASS_A,
    memRead: false,
    memWrite: true,
    nextAddress: 4,
    branchType: BranchType.JUMP,
  };

  return mem;
}

/**
 * Conditional branch: decrement A until zero.
 *
 * 0: A = 3 (ONE + ONE + ONE via three additions)
 * 1: A = A + ONE → A = 2
 * 2: A = A + ONE → A = 3
 * 3: A = A - ONE (SUB)
 * 4: If zero → jump to 6 (halt), else → next (5)
 * 5: Jump back to 3 (loop)
 */
function createConditionalProgram(): MicroInstruction[] {
  const mem: MicroInstruction[] = Array(MICRO_MEMORY_SIZE)
    .fill(null)
    .map(() => ({ ...EMPTY_MICRO_INSTRUCTION }));

  // 0: A = ONE (A = 1)
  mem[0] = {
    busASource: RegisterId.ONE,
    busBSource: null,
    busCDest: RegisterId.A,
    aluOp: ALUOperation.PASS_A,
    memRead: false,
    memWrite: false,
    nextAddress: 1,
    branchType: BranchType.JUMP,
  };

  // 1: A = A + ONE (A = 2)
  mem[1] = {
    busASource: RegisterId.A,
    busBSource: RegisterId.ONE,
    busCDest: RegisterId.A,
    aluOp: ALUOperation.ADD,
    memRead: false,
    memWrite: false,
    nextAddress: 2,
    branchType: BranchType.JUMP,
  };

  // 2: A = A + ONE (A = 3)
  mem[2] = {
    busASource: RegisterId.A,
    busBSource: RegisterId.ONE,
    busCDest: RegisterId.A,
    aluOp: ALUOperation.ADD,
    memRead: false,
    memWrite: false,
    nextAddress: 3,
    branchType: BranchType.JUMP,
  };

  // 3: A = A - ONE (decrement)
  mem[3] = {
    busASource: RegisterId.A,
    busBSource: RegisterId.ONE,
    busCDest: RegisterId.A,
    aluOp: ALUOperation.SUB,
    memRead: false,
    memWrite: false,
    nextAddress: 6,
    branchType: BranchType.IF_ZERO, // if A == 0, jump to 6 (halt)
  };

  // 4: (reached via NEXT from addr 3 when A != 0) → loop back
  mem[4] = {
    ...EMPTY_MICRO_INSTRUCTION,
    nextAddress: 3,
    branchType: BranchType.JUMP,
  };

  return mem;
}

export type SampleProgram = {
  name: string;
  description: string;
  microMemory: MicroInstruction[];
  mainMemory: number[];
};

export const SAMPLE_PROGRAMS: SampleProgram[] = [
  {
    name: "Compteur",
    description: "Incrémente A en boucle (A = A + 1)",
    microMemory: createCounterProgram(),
    mainMemory: createSampleMainMemory(),
  },
  {
    name: "Copie mémoire",
    description: "Copie mainMemory[0] vers mainMemory[1]",
    microMemory: createMemoryCopyProgram(),
    mainMemory: (() => {
      const m = Array(256).fill(0);
      m[0] = 0xcafe;
      return m;
    })(),
  },
  {
    name: "Boucle conditionnelle",
    description: "Décrémente A de 3 à 0 (branchement IF_ZERO)",
    microMemory: createConditionalProgram(),
    mainMemory: Array(256).fill(0),
  },
];

export const SAMPLE_MICRO_MEMORY = SAMPLE_PROGRAMS[0].microMemory;
export const SAMPLE_MAIN_MEMORY = SAMPLE_PROGRAMS[0].mainMemory;
