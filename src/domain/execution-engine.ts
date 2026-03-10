import { clampWord } from "./word";
import {
  type ProcessorState,
  type MicroInstruction,
  RegisterId,
  ALUOperation,
  BranchType,
  Phase,
  EMPTY_MICRO_INSTRUCTION,
  MICRO_MEMORY_SIZE,
} from "./types";

// ─── Pure functions: each phase returns a new state ─────────────────────────

export function fetchPhase(
  state: ProcessorState,
  microMemory: MicroInstruction[],
): ProcessorState {
  const mpc = state.registers[RegisterId.MPC];
  const mir = microMemory[mpc] ?? EMPTY_MICRO_INSTRUCTION;
  return {
    ...state,
    currentMIR: mir,
    currentPhase: Phase.DECODE,
    busA: null,
    busB: null,
    busC: null,
    aluResult: null,
    activeBusASource: null,
    activeBusBSource: null,
    activeBusCDest: null,
  };
}

export function decodePhase(state: ProcessorState): ProcessorState {
  const mir = state.currentMIR;
  return {
    ...state,
    currentPhase: Phase.EXECUTE,
    activeBusASource: mir.busASource,
    activeBusBSource: mir.busBSource,
    activeBusCDest: mir.busCDest,
  };
}

export function executePhase(state: ProcessorState): ProcessorState {
  const mir = state.currentMIR;
  const regs = state.registers;

  const busA = mir.busASource ? regs[mir.busASource] : 0;
  const busB = mir.busBSource ? regs[mir.busBSource] : 0;
  const aluResult = computeALU(mir.aluOp, busA, busB);
  const busC = clampWord(aluResult);

  const newRegs = mir.busCDest
    ? { ...regs, [mir.busCDest]: busC }
    : { ...regs };

  const negative = busC < 0;
  const zero = busC === 0;

  return {
    ...state,
    registers: newRegs,
    flags: { negative, zero },
    busA,
    busB,
    busC,
    aluResult,
    currentPhase: Phase.MEMORY,
  };
}

export function memoryPhase(
  state: ProcessorState,
  mainMemory: number[],
): { state: ProcessorState; mainMemory: number[] } {
  const mir = state.currentMIR;
  const regs = { ...state.registers };
  let mem = mainMemory;

  if (mir.memRead) {
    const address = regs[RegisterId.MAR] & 0xffff;
    regs[RegisterId.MDR] = clampWord(mem[address] ?? 0);
  }

  if (mir.memWrite) {
    const address = regs[RegisterId.MAR] & 0xffff;
    mem = [...mem];
    while (mem.length <= address) mem.push(0);
    mem[address] = clampWord(regs[RegisterId.MDR]);
  }

  return {
    state: { ...state, registers: regs, currentPhase: Phase.ADVANCE },
    mainMemory: mem,
  };
}

export function advancePhase(state: ProcessorState): ProcessorState {
  const mir = state.currentMIR;
  const regs = { ...state.registers };
  const mpc = regs[RegisterId.MPC];

  switch (mir.branchType) {
    case BranchType.NEXT:
      regs[RegisterId.MPC] = mpc + 1;
      break;
    case BranchType.JUMP:
      regs[RegisterId.MPC] = mir.nextAddress;
      break;
    case BranchType.IF_NEG:
      regs[RegisterId.MPC] = state.flags.negative ? mir.nextAddress : mpc + 1;
      break;
    case BranchType.IF_ZERO:
      regs[RegisterId.MPC] = state.flags.zero ? mir.nextAddress : mpc + 1;
      break;
  }

  // Halt if MPC goes out of micro-memory bounds
  const halted = regs[RegisterId.MPC] >= MICRO_MEMORY_SIZE;

  return {
    ...state,
    registers: regs,
    currentPhase: Phase.FETCH,
    halted,
  };
}

// ─── Execute one complete microinstruction (all 5 phases) ───────────────────

export function executeMicroInstruction(
  state: ProcessorState,
  microMemory: MicroInstruction[],
  mainMemory: number[],
): { state: ProcessorState; mainMemory: number[] } {
  let s = fetchPhase(state, microMemory);
  s = decodePhase(s);
  s = executePhase(s);
  const memResult = memoryPhase(s, mainMemory);
  s = advancePhase(memResult.state);
  return { state: s, mainMemory: memResult.mainMemory };
}

// ─── ALU (pure computation) ─────────────────────────────────────────────────

function computeALU(op: ALUOperation, a: number, b: number): number {
  switch (op) {
    case ALUOperation.PASS_A:
      return a;
    case ALUOperation.ADD:
      return a + b;
    case ALUOperation.SUB:
      return a - b;
    case ALUOperation.AND:
      return a & b;
    case ALUOperation.OR:
      return a | b;
    case ALUOperation.NOT_A:
      return ~a;
    case ALUOperation.PASS_B:
      return b;
    case ALUOperation.INC_A:
      return a + 1;
  }
}
