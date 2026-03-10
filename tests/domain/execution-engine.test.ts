import { clampWord, wordToHex, wordToUnsigned } from "../../src/domain/word";
import { describe, it, expect } from "vitest";
import {
  fetchPhase,
  decodePhase,
  executePhase,
  memoryPhase,
  advancePhase,
  executeMicroInstruction,
} from "../../src/domain/execution-engine";
import {
  type ProcessorState,
  type MicroInstruction,
  RegisterId,
  ALUOperation,
  BranchType,
  Phase,
  EMPTY_MICRO_INSTRUCTION,
  createInitialProcessorState,



} from "../../src/domain/types";

// ─── Helpers ────────────────────────────────────────────────────────────────

function makeInstruction(
  overrides: Partial<MicroInstruction> = {},
): MicroInstruction {
  return { ...EMPTY_MICRO_INSTRUCTION, ...overrides };
}

function makeState(overrides: Partial<ProcessorState> = {}): ProcessorState {
  return { ...createInitialProcessorState(), ...overrides };
}

function emptyMicroMemory(size = 64): MicroInstruction[] {
  return Array.from({ length: size }, () => ({ ...EMPTY_MICRO_INSTRUCTION }));
}

// ─── clampWord ──────────────────────────────────────────────────────────────

describe("clampWord", () => {
  it("returns 0 for 0", () => {
    expect(clampWord(0)).toBe(0);
  });

  it("returns positive values in range as-is", () => {
    expect(clampWord(42)).toBe(42);
    expect(clampWord(32767)).toBe(32767);
  });

  it("wraps 32768 to -32768", () => {
    expect(clampWord(32768)).toBe(-32768);
  });

  it("wraps 65535 to -1", () => {
    expect(clampWord(65535)).toBe(-1);
  });

  it("handles negative values", () => {
    expect(clampWord(-1)).toBe(-1);
    expect(clampWord(-32768)).toBe(-32768);
  });

  it("wraps overflow beyond 16 bits", () => {
    expect(clampWord(65536)).toBe(0);
    expect(clampWord(65537)).toBe(1);
  });
});

// ─── wordToHex ──────────────────────────────────────────────────────────────

describe("wordToHex", () => {
  it("formats zero as 0000", () => {
    expect(wordToHex(0)).toBe("0000");
  });

  it("formats positive values", () => {
    expect(wordToHex(255)).toBe("00FF");
    expect(wordToHex(4096)).toBe("1000");
  });

  it("formats negative values as unsigned hex", () => {
    expect(wordToHex(-1)).toBe("FFFF");
    expect(wordToHex(-32768)).toBe("8000");
  });
});

// ─── wordToUnsigned ─────────────────────────────────────────────────────────

describe("wordToUnsigned", () => {
  it("returns positive values as-is", () => {
    expect(wordToUnsigned(0)).toBe(0);
    expect(wordToUnsigned(100)).toBe(100);
  });

  it("converts negative to unsigned 16-bit", () => {
    expect(wordToUnsigned(-1)).toBe(65535);
    expect(wordToUnsigned(-32768)).toBe(32768);
  });
});

// ─── fetchPhase ─────────────────────────────────────────────────────────────

describe("fetchPhase", () => {
  it("loads the microinstruction at MPC into MIR", () => {
    const instr = makeInstruction({
      busASource: RegisterId.A,
      aluOp: ALUOperation.ADD,
    });
    const microMem = emptyMicroMemory();
    microMem[0] = instr;

    const state = makeState();
    const result = fetchPhase(state, microMem);

    expect(result.currentMIR).toEqual(instr);
    expect(result.currentPhase).toBe(Phase.DECODE);
  });

  it("loads from the correct MPC address", () => {
    const instr = makeInstruction({ busASource: RegisterId.B });
    const microMem = emptyMicroMemory();
    microMem[5] = instr;

    const state = makeState({
      registers: {
        ...createInitialProcessorState().registers,
        [RegisterId.MPC]: 5,
      },
    });
    const result = fetchPhase(state, microMem);

    expect(result.currentMIR).toEqual(instr);
  });

  it("clears bus values and active signals", () => {
    const state = makeState({
      busA: 42,
      busB: 10,
      busC: 5,
      aluResult: 52,
      activeBusASource: RegisterId.A,
      activeBusBSource: RegisterId.B,
      activeBusCDest: RegisterId.C,
    });

    const result = fetchPhase(state, emptyMicroMemory());

    expect(result.busA).toBeNull();
    expect(result.busB).toBeNull();
    expect(result.busC).toBeNull();
    expect(result.aluResult).toBeNull();
    expect(result.activeBusASource).toBeNull();
    expect(result.activeBusBSource).toBeNull();
    expect(result.activeBusCDest).toBeNull();
  });

  it("uses EMPTY_MICRO_INSTRUCTION for out-of-bounds MPC", () => {
    const state = makeState({
      registers: {
        ...createInitialProcessorState().registers,
        [RegisterId.MPC]: 999,
      },
    });

    const result = fetchPhase(state, emptyMicroMemory());
    expect(result.currentMIR).toEqual(EMPTY_MICRO_INSTRUCTION);
  });
});

// ─── decodePhase ────────────────────────────────────────────────────────────

describe("decodePhase", () => {
  it("sets active bus sources and destination from MIR", () => {
    const mir = makeInstruction({
      busASource: RegisterId.A,
      busBSource: RegisterId.B,
      busCDest: RegisterId.C,
    });
    const state = makeState({ currentMIR: mir });

    const result = decodePhase(state);

    expect(result.currentPhase).toBe(Phase.EXECUTE);
    expect(result.activeBusASource).toBe(RegisterId.A);
    expect(result.activeBusBSource).toBe(RegisterId.B);
    expect(result.activeBusCDest).toBe(RegisterId.C);
  });

  it("handles null sources", () => {
    const state = makeState({ currentMIR: makeInstruction() });
    const result = decodePhase(state);

    expect(result.activeBusASource).toBeNull();
    expect(result.activeBusBSource).toBeNull();
    expect(result.activeBusCDest).toBeNull();
  });
});

// ─── executePhase — ALU operations ──────────────────────────────────────────

describe("executePhase", () => {
  function setupExecute(
    aluOp: ALUOperation,
    aVal: number,
    bVal: number,
    busASource: RegisterId = RegisterId.A,
    busBSource: RegisterId = RegisterId.B,
    busCDest: RegisterId = RegisterId.C,
  ): ProcessorState {
    const mir = makeInstruction({ busASource, busBSource, busCDest, aluOp });
    return makeState({
      currentMIR: mir,
      currentPhase: Phase.EXECUTE,
      registers: {
        ...createInitialProcessorState().registers,
        [busASource]: aVal,
        [busBSource]: bVal,
      },
    });
  }

  it("PASS_A passes bus A value through", () => {
    const result = executePhase(setupExecute(ALUOperation.PASS_A, 42, 10));
    expect(result.busC).toBe(42);
    expect(result.registers[RegisterId.C]).toBe(42);
  });

  it("PASS_B passes bus B value through", () => {
    const result = executePhase(setupExecute(ALUOperation.PASS_B, 42, 10));
    expect(result.busC).toBe(10);
  });

  it("ADD adds A and B", () => {
    const result = executePhase(setupExecute(ALUOperation.ADD, 30, 12));
    expect(result.busC).toBe(42);
  });

  it("ADD wraps on overflow", () => {
    const result = executePhase(setupExecute(ALUOperation.ADD, 32767, 1));
    expect(result.busC).toBe(-32768);
  });

  it("SUB subtracts B from A", () => {
    const result = executePhase(setupExecute(ALUOperation.SUB, 50, 8));
    expect(result.busC).toBe(42);
  });

  it("AND performs bitwise AND", () => {
    const result = executePhase(setupExecute(ALUOperation.AND, 0xff, 0x0f));
    expect(result.busC).toBe(0x0f);
  });

  it("OR performs bitwise OR", () => {
    const result = executePhase(setupExecute(ALUOperation.OR, 0xf0, 0x0f));
    expect(result.busC).toBe(0xff);
  });

  it("NOT_A inverts A", () => {
    const result = executePhase(setupExecute(ALUOperation.NOT_A, 0, 0));
    expect(result.busC).toBe(-1); // ~0 = -1 in signed 16-bit
  });

  it("INC_A increments A by 1", () => {
    const result = executePhase(setupExecute(ALUOperation.INC_A, 41, 0));
    expect(result.busC).toBe(42);
  });

  describe("flags", () => {
    it("sets zero flag when result is 0", () => {
      const result = executePhase(setupExecute(ALUOperation.SUB, 5, 5));
      expect(result.flags.zero).toBe(true);
      expect(result.flags.negative).toBe(false);
    });

    it("sets negative flag when result is negative", () => {
      const result = executePhase(setupExecute(ALUOperation.SUB, 5, 10));
      expect(result.flags.negative).toBe(true);
      expect(result.flags.zero).toBe(false);
    });

    it("clears both flags for positive non-zero result", () => {
      const result = executePhase(setupExecute(ALUOperation.ADD, 1, 1));
      expect(result.flags.zero).toBe(false);
      expect(result.flags.negative).toBe(false);
    });
  });

  it("does not write to register when busCDest is null", () => {
    const mir = makeInstruction({
      busASource: RegisterId.A,
      busBSource: RegisterId.B,
      busCDest: null,
      aluOp: ALUOperation.ADD,
    });
    const state = makeState({
      currentMIR: mir,
      currentPhase: Phase.EXECUTE,
      registers: {
        ...createInitialProcessorState().registers,
        [RegisterId.A]: 10,
        [RegisterId.B]: 20,
        [RegisterId.C]: 99,
      },
    });

    const result = executePhase(state);
    expect(result.registers[RegisterId.C]).toBe(99); // unchanged
    expect(result.busC).toBe(30); // ALU still computes
  });

  it("transitions to MEMORY phase", () => {
    const result = executePhase(setupExecute(ALUOperation.PASS_A, 0, 0));
    expect(result.currentPhase).toBe(Phase.MEMORY);
  });
});

// ─── memoryPhase ────────────────────────────────────────────────────────────

describe("memoryPhase", () => {
  it("reads from main memory into MDR when memRead is set", () => {
    const mir = makeInstruction({ memRead: true });
    const state = makeState({
      currentMIR: mir,
      currentPhase: Phase.MEMORY,
      registers: {
        ...createInitialProcessorState().registers,
        [RegisterId.MAR]: 3,
      },
    });
    const mainMemory = [10, 20, 30, 42, 50];

    const result = memoryPhase(state, mainMemory);

    expect(result.state.registers[RegisterId.MDR]).toBe(42);
    expect(result.state.currentPhase).toBe(Phase.ADVANCE);
  });

  it("writes MDR to main memory when memWrite is set", () => {
    const mir = makeInstruction({ memWrite: true });
    const state = makeState({
      currentMIR: mir,
      currentPhase: Phase.MEMORY,
      registers: {
        ...createInitialProcessorState().registers,
        [RegisterId.MAR]: 2,
        [RegisterId.MDR]: 99,
      },
    });
    const mainMemory = [0, 0, 0, 0, 0];

    const result = memoryPhase(state, mainMemory);

    expect(result.mainMemory[2]).toBe(99);
    expect(result.mainMemory).not.toBe(mainMemory); // immutable
  });

  it("extends memory if writing beyond current size", () => {
    const mir = makeInstruction({ memWrite: true });
    const state = makeState({
      currentMIR: mir,
      registers: {
        ...createInitialProcessorState().registers,
        [RegisterId.MAR]: 10,
        [RegisterId.MDR]: 42,
      },
    });
    const mainMemory = [0, 0, 0];

    const result = memoryPhase(state, mainMemory);

    expect(result.mainMemory.length).toBe(11);
    expect(result.mainMemory[10]).toBe(42);
  });

  it("does nothing when neither memRead nor memWrite", () => {
    const state = makeState({ currentMIR: makeInstruction() });
    const mainMemory = [1, 2, 3];

    const result = memoryPhase(state, mainMemory);

    expect(result.mainMemory).toBe(mainMemory); // same reference
    expect(result.state.currentPhase).toBe(Phase.ADVANCE);
  });
});

// ─── advancePhase — branch types ────────────────────────────────────────────

describe("advancePhase", () => {
  it("NEXT increments MPC by 1", () => {
    const state = makeState({
      currentMIR: makeInstruction({ branchType: BranchType.NEXT }),
      registers: {
        ...createInitialProcessorState().registers,
        [RegisterId.MPC]: 5,
      },
    });

    const result = advancePhase(state);

    expect(result.registers[RegisterId.MPC]).toBe(6);
    expect(result.currentPhase).toBe(Phase.FETCH);
  });

  it("JUMP sets MPC to nextAddress", () => {
    const state = makeState({
      currentMIR: makeInstruction({
        branchType: BranchType.JUMP,
        nextAddress: 20,
      }),
      registers: {
        ...createInitialProcessorState().registers,
        [RegisterId.MPC]: 5,
      },
    });

    const result = advancePhase(state);
    expect(result.registers[RegisterId.MPC]).toBe(20);
  });

  it("IF_NEG jumps when negative flag is set", () => {
    const state = makeState({
      currentMIR: makeInstruction({
        branchType: BranchType.IF_NEG,
        nextAddress: 30,
      }),
      flags: { negative: true, zero: false },
      registers: {
        ...createInitialProcessorState().registers,
        [RegisterId.MPC]: 5,
      },
    });

    const result = advancePhase(state);
    expect(result.registers[RegisterId.MPC]).toBe(30);
  });

  it("IF_NEG falls through when negative flag is not set", () => {
    const state = makeState({
      currentMIR: makeInstruction({
        branchType: BranchType.IF_NEG,
        nextAddress: 30,
      }),
      flags: { negative: false, zero: false },
      registers: {
        ...createInitialProcessorState().registers,
        [RegisterId.MPC]: 5,
      },
    });

    const result = advancePhase(state);
    expect(result.registers[RegisterId.MPC]).toBe(6);
  });

  it("IF_ZERO jumps when zero flag is set", () => {
    const state = makeState({
      currentMIR: makeInstruction({
        branchType: BranchType.IF_ZERO,
        nextAddress: 15,
      }),
      flags: { negative: false, zero: true },
      registers: {
        ...createInitialProcessorState().registers,
        [RegisterId.MPC]: 5,
      },
    });

    const result = advancePhase(state);
    expect(result.registers[RegisterId.MPC]).toBe(15);
  });

  it("IF_ZERO falls through when zero flag is not set", () => {
    const state = makeState({
      currentMIR: makeInstruction({
        branchType: BranchType.IF_ZERO,
        nextAddress: 15,
      }),
      flags: { negative: false, zero: false },
      registers: {
        ...createInitialProcessorState().registers,
        [RegisterId.MPC]: 5,
      },
    });

    const result = advancePhase(state);
    expect(result.registers[RegisterId.MPC]).toBe(6);
  });
});

// ─── executeMicroInstruction (end-to-end) ───────────────────────────────────

describe("executeMicroInstruction", () => {
  it("executes a full microinstruction cycle", () => {
    // Instruction: load ONE into register A via PASS_A, then advance
    const instr = makeInstruction({
      busASource: RegisterId.ONE,
      busCDest: RegisterId.A,
      aluOp: ALUOperation.PASS_A,
      branchType: BranchType.NEXT,
    });
    const microMem = emptyMicroMemory();
    microMem[0] = instr;

    const state = createInitialProcessorState();
    const result = executeMicroInstruction(state, microMem, []);

    expect(result.state.registers[RegisterId.A]).toBe(1);
    expect(result.state.registers[RegisterId.MPC]).toBe(1);
    expect(result.state.currentPhase).toBe(Phase.FETCH);
  });

  it("performs memory read during the cycle", () => {
    // Load address 2 into MAR first, then read memory
    const instr = makeInstruction({
      busASource: RegisterId.MAR,
      aluOp: ALUOperation.PASS_A,
      memRead: true,
      branchType: BranchType.NEXT,
    });
    const microMem = emptyMicroMemory();
    microMem[0] = instr;

    const state = makeState({
      registers: {
        ...createInitialProcessorState().registers,
        [RegisterId.MAR]: 2,
      },
    });
    const mainMemory = [10, 20, 42, 30];

    const result = executeMicroInstruction(state, microMem, mainMemory);

    expect(result.state.registers[RegisterId.MDR]).toBe(42);
  });

  it("performs memory write during the cycle", () => {
    const instr = makeInstruction({
      memWrite: true,
      branchType: BranchType.NEXT,
    });
    const microMem = emptyMicroMemory();
    microMem[0] = instr;

    const state = makeState({
      registers: {
        ...createInitialProcessorState().registers,
        [RegisterId.MAR]: 1,
        [RegisterId.MDR]: 99,
      },
    });

    const result = executeMicroInstruction(state, microMem, [0, 0, 0]);

    expect(result.mainMemory[1]).toBe(99);
  });

  it("handles ADD with jump back to address 0", () => {
    // A = A + B, then jump to address 0
    const instr = makeInstruction({
      busASource: RegisterId.A,
      busBSource: RegisterId.B,
      busCDest: RegisterId.A,
      aluOp: ALUOperation.ADD,
      branchType: BranchType.JUMP,
      nextAddress: 0,
    });
    const microMem = emptyMicroMemory();
    microMem[0] = instr;

    const state = makeState({
      registers: {
        ...createInitialProcessorState().registers,
        [RegisterId.A]: 10,
        [RegisterId.B]: 32,
      },
    });

    const result = executeMicroInstruction(state, microMem, []);

    expect(result.state.registers[RegisterId.A]).toBe(42);
    expect(result.state.registers[RegisterId.MPC]).toBe(0);
  });
});
