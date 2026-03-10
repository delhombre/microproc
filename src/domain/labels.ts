import { RegisterId, ALUOperation, Phase, MacroOp } from "./types";

export const REGISTER_LABELS: Record<RegisterId, string> = {
  [RegisterId.A]: "A",
  [RegisterId.B]: "B",
  [RegisterId.C]: "C",
  [RegisterId.D]: "D",
  [RegisterId.MAR]: "MAR",
  [RegisterId.MDR]: "MDR",
  [RegisterId.MPC]: "MPC",
  [RegisterId.ONE]: "ONE",
};

export const ALU_OP_LABELS: Record<ALUOperation, string> = {
  [ALUOperation.PASS_A]: "A",
  [ALUOperation.ADD]: "A+B",
  [ALUOperation.SUB]: "A\u2212B",
  [ALUOperation.AND]: "A\u2227B",
  [ALUOperation.OR]: "A\u2228B",
  [ALUOperation.NOT_A]: "\u00ACA",
  [ALUOperation.PASS_B]: "B",
  [ALUOperation.INC_A]: "A+1",
};

export const PHASE_LABELS: Record<Phase, string> = {
  [Phase.FETCH]: "Fetch",
  [Phase.DECODE]: "Decode",
  [Phase.EXECUTE]: "Execute",
  [Phase.MEMORY]: "Memory",
  [Phase.ADVANCE]: "Advance",
};

export const MACRO_OP_LABELS: Record<number, string> = {
  [MacroOp.LOAD]: "LOAD",
  [MacroOp.STORE]: "STORE",
  [MacroOp.ADD]: "ADD",
  [MacroOp.SUB]: "SUB",
  [MacroOp.MULT]: "MULT",
  [MacroOp.DIV]: "DIV",
  [MacroOp.JMP]: "JMP",
  [MacroOp.JMPZERO]: "JMPZERO",
  [MacroOp.JMPNEG]: "JMPNEG",
  [MacroOp.JMPSUB]: "JMPSUB",
  [MacroOp.RETURN]: "RETURN",
  [MacroOp.STOP]: "STOP",
};
