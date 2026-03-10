import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  parseMMM,
  parsePMM,
  parseMMMLine,
  parseMMMWithErrors,
  parsePMMWithErrors,
  exportMMM,
  exportPMM,
  serializeMicroMemory,
  deserializeMicroMemory,
  serializeMainMemory,
  deserializeMainMemory,
} from "../../src/infrastructure/parsers";
import {
  RegisterId,
  ALUOperation,
  EMPTY_MICRO_INSTRUCTION,
} from "../../src/domain/types";

// ─── Fixtures (real data from professor's program) ──────────────────────────

const FIXTURES_DIR = resolve(__dirname, "../../Microprogram/data");

function readFixture(filename: string): string {
  return readFileSync(resolve(FIXTURES_DIR, filename), "utf-8");
}

// ─── parseMMMLine ───────────────────────────────────────────────────────────

describe("parseMMMLine", () => {
  it("returns empty instruction for insufficient bits", () => {
    const result = parseMMMLine([0, 1, 0]);
    expect(result).toEqual(EMPTY_MICRO_INSTRUCTION);
  });

  it("decodes a line with all fields set", () => {
    // Line 0 from interpreter.mmm: 0;1;0;0;0;0;0;0;0;0;0;0;0;1;1;0;1;0;0;0;0;1
    const bits = [0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 1, 0, 0, 0, 0, 1];
    const result = parseMMMLine(bits);

    expect(result.memRead).toBe(false);
    expect(result.memWrite).toBe(true);
  });

  it("decodes register sources correctly", () => {
    // busA = register index 1 (A) = bits 0-3: 0001
    // busB = register index 2 (B) = bits 4-7: 0010
    // busC = register index 3 (C) = bits 8-11: 0011
    const bits = [0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    const result = parseMMMLine(bits);

    expect(result.busASource).toBe(RegisterId.A);
    expect(result.busBSource).toBe(RegisterId.B);
    expect(result.busCDest).toBe(RegisterId.C);
  });

  it("decodes null register for index 0", () => {
    const bits = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    const result = parseMMMLine(bits);

    expect(result.busASource).toBeNull();
    expect(result.busBSource).toBeNull();
    expect(result.busCDest).toBeNull();
  });

  it("decodes ALU operations", () => {
    // ALU bits 12-14: 001 = ADD
    const bits = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0];
    const result = parseMMMLine(bits);
    expect(result.aluOp).toBe(ALUOperation.ADD);
  });

  it("decodes memRead and memWrite flags", () => {
    // bit 15 = memRead, bit 16 = memWrite
    const bitsRead = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0];
    expect(parseMMMLine(bitsRead).memRead).toBe(true);
    expect(parseMMMLine(bitsRead).memWrite).toBe(false);

    const bitsWrite = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0];
    expect(parseMMMLine(bitsWrite).memRead).toBe(false);
    expect(parseMMMLine(bitsWrite).memWrite).toBe(true);
  });
});

// ─── parseMMM (with real fixture) ───────────────────────────────────────────

describe("parseMMM", () => {
  it("parses the professor's interpreter.mmm file", () => {
    const content = readFixture("interpreter.mmm");
    const memory = parseMMM(content);

    expect(memory).toHaveLength(64);

    // Address 0 should be a valid instruction (not empty)
    const instr0 = memory[0];
    expect(instr0).not.toEqual(EMPTY_MICRO_INSTRUCTION);
  });

  it("parses all addresses from interpreter.mmm", () => {
    const content = readFixture("interpreter.mmm");
    const memory = parseMMM(content);

    // Count non-empty instructions
    const nonEmpty = memory.filter(
      (instr) => JSON.stringify(instr) !== JSON.stringify(EMPTY_MICRO_INSTRUCTION),
    );

    // interpreter.mmm has 47 lines of instructions
    expect(nonEmpty.length).toBeGreaterThanOrEqual(40);
  });

  it("leaves gaps as empty instructions", () => {
    const content = readFixture("interpreter.mmm");
    const memory = parseMMM(content);

    // Addresses 38-54 should be empty (gap in the file between 37 and 55)
    for (let i = 38; i <= 54; i++) {
      expect(memory[i]).toEqual(EMPTY_MICRO_INSTRUCTION);
    }
  });

  it("handles empty string", () => {
    const memory = parseMMM("");
    expect(memory).toHaveLength(64);
    expect(memory.every((i) => JSON.stringify(i) === JSON.stringify(EMPTY_MICRO_INSTRUCTION))).toBe(
      true,
    );
  });

  it("skips malformed lines", () => {
    const content = "not a valid line\n0;1;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;\n";
    const memory = parseMMM(content);
    expect(memory).toHaveLength(64);
    // Address 0 should have been parsed from the valid line
    // (the first line is skipped because it's malformed)
  });

  it("ignores addresses out of range", () => {
    const content = "100;1;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;\n";
    const memory = parseMMM(content);
    // All should be empty since address 100 >= 64
    expect(memory.every((i) => JSON.stringify(i) === JSON.stringify(EMPTY_MICRO_INSTRUCTION))).toBe(
      true,
    );
  });
});

// ─── parsePMM (with real fixture) ───────────────────────────────────────────

describe("parsePMM", () => {
  it("parses the professor's test.pmm file", () => {
    const content = readFixture("test.pmm");
    const memory = parsePMM(content);

    expect(memory.length).toBeGreaterThan(0);
  });

  it("parses address:value pairs correctly", () => {
    const content = readFixture("test.pmm");
    const memory = parsePMM(content);

    // From test.pmm: "15:-1" means address 15 = -1
    expect(memory[15]).toBe(-1);

    // "12:5" means address 12 = 5
    expect(memory[12]).toBe(5);
    // "13:5"
    expect(memory[13]).toBe(5);
  });

  it("fills gaps with zeros", () => {
    const content = "5:42\n";
    const memory = parsePMM(content);

    expect(memory[0]).toBe(0);
    expect(memory[1]).toBe(0);
    expect(memory[5]).toBe(42);
  });

  it("handles empty string", () => {
    const memory = parsePMM("");
    expect(memory).toHaveLength(0);
  });

  it("skips malformed lines", () => {
    const content = "abc\nno-colon\n3:42\n";
    const memory = parsePMM(content);

    expect(memory[3]).toBe(42);
  });

  it("clamps values to 16-bit signed range", () => {
    const content = "0:32768\n"; // Should wrap to -32768
    const memory = parsePMM(content);

    expect(memory[0]).toBe(-32768);
  });
});

// ─── JSON serialization roundtrip ───────────────────────────────────────────

describe("JSON serialization", () => {
  it("roundtrips micro memory through JSON", () => {
    const content = readFixture("interpreter.mmm");
    const original = parseMMM(content);

    const json = serializeMicroMemory(original);
    const restored = deserializeMicroMemory(json);

    expect(restored).toEqual(original);
  });

  it("roundtrips main memory through JSON", () => {
    const content = readFixture("test.pmm");
    const original = parsePMM(content);

    const json = serializeMainMemory(original);
    const restored = deserializeMainMemory(json);

    expect(restored).toEqual(original);
  });
});

// ─── parseMMMWithErrors ─────────────────────────────────────────────────────

describe("parseMMMWithErrors", () => {
  it("returns warnings for professor's file (has address 72 > 63)", () => {
    const content = readFixture("interpreter.mmm");
    const result = parseMMMWithErrors(content);

    // The professor's file has address 72 which is out of range (0-63)
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.some((w) => w.message.includes("hors limites"))).toBe(true);
    }
  });

  it("returns errors for malformed lines", () => {
    const content = "bad line\n0;1;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;\n";
    const result = parseMMMWithErrors(content);

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.length).toBeGreaterThan(0);
      expect(result.error[0].line).toBe(1);
    }
  });

  it("returns errors for out-of-range addresses", () => {
    const content = "100;1;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;0;\n";
    const result = parseMMMWithErrors(content);

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error[0].message).toContain("hors limites");
    }
  });
});

// ─── parsePMMWithErrors ─────────────────────────────────────────────────────

describe("parsePMMWithErrors", () => {
  it("returns ok for valid content", () => {
    const content = readFixture("test.pmm");
    const result = parsePMMWithErrors(content);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.length).toBeGreaterThan(0);
    }
  });

  it("returns errors for malformed lines", () => {
    const content = "no-colon\n3:42\n";
    const result = parsePMMWithErrors(content);

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error[0].line).toBe(1);
    }
  });
});

// ─── MMM/PMM Export ─────────────────────────────────────────────────────────

describe("exportMMM", () => {
  it("exports non-empty instructions in MMM format", () => {
    const content = readFixture("interpreter.mmm");
    const memory = parseMMM(content);
    const exported = exportMMM(memory);

    expect(exported.length).toBeGreaterThan(0);
    // Should have one line per non-empty instruction
    const lines = exported.split("\n");
    expect(lines.length).toBeGreaterThan(30);
    // Each line should start with an address and contain semicolons
    expect(lines[0]).toMatch(/^\d+;/);
  });
});

describe("exportPMM", () => {
  it("exports non-zero values in PMM format", () => {
    const content = readFixture("test.pmm");
    const memory = parsePMM(content);
    const exported = exportPMM(memory);

    expect(exported.length).toBeGreaterThan(0);
    const lines = exported.split("\n");
    // Each line should be address:value
    expect(lines[0]).toMatch(/^\d+:-?\d+$/);
  });

  it("roundtrips PMM through export/parse", () => {
    const original = [0, 0, 42, 0, -1, 100];
    const exported = exportPMM(original);
    const parsed = parsePMM(exported);

    // parsePMM fills up to max address, so compare relevant indices
    expect(parsed[2]).toBe(42);
    expect(parsed[4]).toBe(-1);
    expect(parsed[5]).toBe(100);
  });
});
