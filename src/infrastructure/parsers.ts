import { clampWord } from "../domain/word";
import {
  type MicroInstruction,
  RegisterId,
  ALUOperation,
  BranchType,
  EMPTY_MICRO_INSTRUCTION,
  MICRO_MEMORY_SIZE,
} from "../domain/types";
import { type Result, ok, err } from "../domain/result";

// ─── MMM Parser (original micro-memory format) ─────────────────────────────
// Format: address;bit0;bit1;...;bit21;
//
// Bit layout (22 control bits per microinstruction):
//   Bits  0-3:  Bus A source register (4-bit register index)
//   Bits  4-7:  Bus B source register (4-bit register index)
//   Bits  8-11: Bus C destination register (4-bit register index)
//   Bits 12-14: ALU operation (3-bit code)
//   Bit  15:    Memory read flag
//   Bit  16:    Memory write flag
//   Bits 17-21: Next address (5 bits)
//   Bits 20-21: Branch type (2 bits) — overlaps with next address bits 3-4
//
// Note: Bits 20-21 serve double duty as both the high bits of nextAddress
// and the branch type encoding. This matches the original hardware design.

const REGISTER_BY_INDEX: (RegisterId | null)[] = [
  null,
  RegisterId.A,
  RegisterId.B,
  RegisterId.C,
  RegisterId.D,
  RegisterId.MAR,
  RegisterId.MDR,
  RegisterId.MPC,
  RegisterId.ONE,
];

const ALU_OPS: ALUOperation[] = [
  ALUOperation.PASS_A,
  ALUOperation.ADD,
  ALUOperation.SUB,
  ALUOperation.AND,
  ALUOperation.OR,
  ALUOperation.NOT_A,
  ALUOperation.PASS_B,
  ALUOperation.INC_A,
];

const BRANCH_TYPES: BranchType[] = [
  BranchType.NEXT,
  BranchType.JUMP,
  BranchType.IF_NEG,
  BranchType.IF_ZERO,
];

function decodeRegister(bits: number[], offset: number): RegisterId | null {
  const index =
    (bits[offset] << 3) |
    (bits[offset + 1] << 2) |
    (bits[offset + 2] << 1) |
    bits[offset + 3];
  return REGISTER_BY_INDEX[index] ?? null;
}

function encodeRegister(reg: RegisterId | null): number[] {
  const index = reg === null ? 0 : REGISTER_BY_INDEX.indexOf(reg);
  const i = index === -1 ? 0 : index;
  return [(i >> 3) & 1, (i >> 2) & 1, (i >> 1) & 1, i & 1];
}

function decodeALUOp(bits: number[]): ALUOperation {
  const code = (bits[0] << 2) | (bits[1] << 1) | bits[2];
  return ALU_OPS[code] ?? ALUOperation.PASS_A;
}

function encodeALUOp(op: ALUOperation): number[] {
  const code = ALU_OPS.indexOf(op);
  const c = code === -1 ? 0 : code;
  return [(c >> 2) & 1, (c >> 1) & 1, c & 1];
}

function decodeBranchType(bits: number[]): BranchType {
  const code = (bits[0] << 1) | bits[1];
  return BRANCH_TYPES[code] ?? BranchType.NEXT;
}

function decodeNextAddress(bits: number[]): number {
  let addr = 0;
  for (let i = 0; i < bits.length; i++) {
    addr = (addr << 1) | bits[i];
  }
  return addr;
}

function encodeNextAddressAndBranch(
  nextAddress: number,
  branchType: BranchType,
): number[] {
  const branchCode = BRANCH_TYPES.indexOf(branchType);
  const bc = branchCode === -1 ? 0 : branchCode;
  // Bits 17-19: low 3 bits of nextAddress, Bits 20-21: branch type
  const addr = nextAddress & 0x07; // 3 bits
  return [
    (addr >> 2) & 1,
    (addr >> 1) & 1,
    addr & 1,
    (bc >> 1) & 1,
    bc & 1,
  ];
}

export function parseMMMLine(bits: number[]): MicroInstruction {
  if (bits.length < 22) return { ...EMPTY_MICRO_INSTRUCTION };

  return {
    busASource: decodeRegister(bits, 0),
    busBSource: decodeRegister(bits, 4),
    busCDest: decodeRegister(bits, 8),
    aluOp: decodeALUOp(bits.slice(12, 15)),
    memRead: bits[15] === 1,
    memWrite: bits[16] === 1,
    nextAddress: decodeNextAddress(bits.slice(17, 22)),
    branchType: decodeBranchType(bits.slice(20, 22)),
  };
}

export interface ParseWarning {
  line: number;
  message: string;
}

export function parseMMMWithErrors(
  content: string,
): Result<MicroInstruction[], ParseWarning[]> {
  const memory: MicroInstruction[] = Array(MICRO_MEMORY_SIZE)
    .fill(null)
    .map(() => ({ ...EMPTY_MICRO_INSTRUCTION }));
  const warnings: ParseWarning[] = [];

  const lines = content.split("\n");
  for (let lineNum = 0; lineNum < lines.length; lineNum++) {
    const trimmed = lines[lineNum].trim();
    if (!trimmed) continue;

    const parts = trimmed.split(";").filter((p) => p !== "");
    if (parts.length < 2) {
      warnings.push({ line: lineNum + 1, message: `Format invalide: "${trimmed}"` });
      continue;
    }

    const address = parseInt(parts[0], 10);
    if (isNaN(address)) {
      warnings.push({ line: lineNum + 1, message: `Adresse invalide: "${parts[0]}"` });
      continue;
    }
    if (address < 0 || address >= MICRO_MEMORY_SIZE) {
      warnings.push({ line: lineNum + 1, message: `Adresse hors limites: ${address} (0-${MICRO_MEMORY_SIZE - 1})` });
      continue;
    }

    const bits = parts.slice(1).map((p) => parseInt(p, 10));
    if (bits.length < 22) {
      warnings.push({ line: lineNum + 1, message: `${bits.length} bits au lieu de 22` });
      continue;
    }

    memory[address] = parseMMMLine(bits);
  }

  if (warnings.length > 0) {
    return err(warnings);
  }
  return ok(memory);
}

export function parsePMMWithErrors(
  content: string,
): Result<number[], ParseWarning[]> {
  const memory: number[] = [];
  const warnings: ParseWarning[] = [];

  const lines = content.split("\n");
  for (let lineNum = 0; lineNum < lines.length; lineNum++) {
    const trimmed = lines[lineNum].trim();
    if (!trimmed) continue;

    const [addrStr, valStr] = trimmed.split(":");
    if (!addrStr || valStr === undefined) {
      warnings.push({ line: lineNum + 1, message: `Format invalide (attendu adresse:valeur): "${trimmed}"` });
      continue;
    }

    const address = parseInt(addrStr, 10);
    const value = parseInt(valStr, 10);

    if (isNaN(address)) {
      warnings.push({ line: lineNum + 1, message: `Adresse invalide: "${addrStr}"` });
      continue;
    }
    if (isNaN(value)) {
      warnings.push({ line: lineNum + 1, message: `Valeur invalide: "${valStr}"` });
      continue;
    }

    while (memory.length <= address) memory.push(0);
    memory[address] = clampWord(value);
  }

  if (warnings.length > 0) {
    return err(warnings);
  }
  return ok(memory);
}

// ─── Legacy parsers (silent, for backwards compatibility) ───────────────────

export function parseMMM(content: string): MicroInstruction[] {
  const memory: MicroInstruction[] = Array(MICRO_MEMORY_SIZE)
    .fill(null)
    .map(() => ({ ...EMPTY_MICRO_INSTRUCTION }));

  for (const line of content.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed === "\u2192") continue;

    const parts = trimmed.split(";").filter((p) => p !== "");
    if (parts.length < 2) continue;

    const address = parseInt(parts[0], 10);
    if (isNaN(address) || address < 0 || address >= MICRO_MEMORY_SIZE) continue;

    const bits = parts.slice(1).map((p) => parseInt(p, 10));
    memory[address] = parseMMMLine(bits);
  }

  return memory;
}

export function parsePMM(content: string): number[] {
  const memory: number[] = [];

  for (const line of content.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed === "\u2192") continue;

    const [addrStr, valStr] = trimmed.split(":");
    if (!addrStr || !valStr) continue;

    const address = parseInt(addrStr, 10);
    const value = parseInt(valStr, 10);
    if (isNaN(address) || isNaN(value)) continue;

    while (memory.length <= address) memory.push(0);
    memory[address] = clampWord(value);
  }

  return memory;
}

// ─── MMM/PMM Export ─────────────────────────────────────────────────────────

export function exportMMM(memory: MicroInstruction[]): string {
  const lines: string[] = [];

  for (let addr = 0; addr < memory.length; addr++) {
    const instr = memory[addr];
    if (JSON.stringify(instr) === JSON.stringify(EMPTY_MICRO_INSTRUCTION)) continue;

    const bits = [
      ...encodeRegister(instr.busASource),
      ...encodeRegister(instr.busBSource),
      ...encodeRegister(instr.busCDest),
      ...encodeALUOp(instr.aluOp),
      instr.memRead ? 1 : 0,
      instr.memWrite ? 1 : 0,
      ...encodeNextAddressAndBranch(instr.nextAddress, instr.branchType),
    ];

    lines.push(`${addr};${bits.join(";")};`);
  }

  return lines.join("\n");
}

export function exportPMM(memory: number[]): string {
  const lines: string[] = [];

  for (let addr = 0; addr < memory.length; addr++) {
    if (memory[addr] !== 0) {
      lines.push(`${addr}:${memory[addr]}`);
    }
  }

  return lines.join("\n");
}

// ─── JSON serialization ────────────────────────────────────────────────────

export function serializeMicroMemory(memory: MicroInstruction[]): string {
  return JSON.stringify(memory, null, 2);
}

export function deserializeMicroMemory(json: string): MicroInstruction[] {
  return JSON.parse(json);
}

export function serializeMainMemory(memory: number[]): string {
  return JSON.stringify(memory);
}

export function deserializeMainMemory(json: string): number[] {
  return JSON.parse(json);
}
