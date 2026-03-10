// ─── Register identifiers ───────────────────────────────────────────────────
export enum RegisterId {
  A = "A",
  B = "B",
  C = "C",
  D = "D",
  MAR = "MAR", // Memory Address Register
  MDR = "MDR", // Memory Data Register
  MPC = "MPC", // Micro Program Counter
  ONE = "ONE", // Constant 1
}

export const ALL_REGISTER_IDS = Object.values(RegisterId);

// ─── ALU operations ─────────────────────────────────────────────────────────
export enum ALUOperation {
  PASS_A = "PASS_A",
  ADD = "ADD",
  SUB = "SUB",
  AND = "AND",
  OR = "OR",
  NOT_A = "NOT_A",
  PASS_B = "PASS_B",
  INC_A = "INC_A",
}

// ─── Branch types ───────────────────────────────────────────────────────────
export enum BranchType {
  NEXT = "NEXT",         // MPC ← MPC + 1
  JUMP = "JUMP",         // MPC ← nextAddress
  IF_NEG = "IF_NEG",     // MPC ← nextAddress if N flag, else MPC + 1
  IF_ZERO = "IF_ZERO",   // MPC ← nextAddress if Z flag, else MPC + 1
}

// ─── Execution phases ───────────────────────────────────────────────────────
export enum Phase {
  FETCH = 1,    // MIR ← MicroMem[MPC]
  DECODE = 2,   // Decode control signals from MIR
  EXECUTE = 3,  // Route data through buses and ALU
  MEMORY = 4,   // Memory read/write
  ADVANCE = 5,  // Update MPC
}

// ─── Macro instructions (high-level ISA) ────────────────────────────────────
export enum MacroOp {
  LOAD = 0,
  STORE = 1,
  ADD = 2,
  SUB = 3,
  MULT = 4,
  DIV = 5,
  JMP = 6,
  JMPZERO = 7,
  JMPNEG = 8,
  JMPSUB = 9,
  RETURN = 10,
  STOP = 11,
}

// ─── Microinstruction (decoded) ─────────────────────────────────────────────
export interface MicroInstruction {
  busASource: RegisterId | null;
  busBSource: RegisterId | null;
  busCDest: RegisterId | null;
  aluOp: ALUOperation;
  memRead: boolean;
  memWrite: boolean;
  nextAddress: number;
  branchType: BranchType;
}

export const EMPTY_MICRO_INSTRUCTION: MicroInstruction = {
  busASource: null,
  busBSource: null,
  busCDest: null,
  aluOp: ALUOperation.PASS_A,
  memRead: false,
  memWrite: false,
  nextAddress: 0,
  branchType: BranchType.NEXT,
};

// ─── Processor state snapshot (immutable) ───────────────────────────────────
export interface ProcessorState {
  registers: Record<RegisterId, number>;
  flags: { negative: boolean; zero: boolean };
  currentMIR: MicroInstruction;
  currentPhase: Phase;
  halted: boolean;

  // Bus values (for visualization)
  busA: number | null;
  busB: number | null;
  busC: number | null;
  aluResult: number | null;

  // Active signals (for visualization)
  activeBusASource: RegisterId | null;
  activeBusBSource: RegisterId | null;
  activeBusCDest: RegisterId | null;
}

export function createInitialProcessorState(): ProcessorState {
  return {
    registers: {
      [RegisterId.A]: 0,
      [RegisterId.B]: 0,
      [RegisterId.C]: 0,
      [RegisterId.D]: 0,
      [RegisterId.MAR]: 0,
      [RegisterId.MDR]: 0,
      [RegisterId.MPC]: 0,
      [RegisterId.ONE]: 1,
    },
    flags: { negative: false, zero: false },
    currentMIR: EMPTY_MICRO_INSTRUCTION,
    currentPhase: Phase.FETCH,
    halted: false,
    busA: null,
    busB: null,
    busC: null,
    aluResult: null,
    activeBusASource: null,
    activeBusBSource: null,
    activeBusCDest: null,
  };
}

// ─── Memory types ───────────────────────────────────────────────────────────
export const MICRO_MEMORY_SIZE = 64;
export const DEFAULT_MAIN_MEMORY_SIZE = 256;
