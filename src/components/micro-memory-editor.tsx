import { ALU_OP_LABELS } from "../domain/labels";
import { motion } from "motion/react";
import { useSimulatorStore } from "../store/use-simulator-store";
import {
  RegisterId,
  ALUOperation,
  BranchType,

  EMPTY_MICRO_INSTRUCTION,
  type MicroInstruction,
} from "../domain/types";
import { listVariants, mountVariants } from "../design/motion";
import { useRef } from "react";
import { parseMMM } from "../infrastructure/parsers";
import { SAMPLE_PROGRAMS } from "../domain/samples";

const REG_OPTIONS: { label: string; value: RegisterId | "" }[] = [
  { label: "—", value: "" },
  ...Object.values(RegisterId).map((id) => ({ label: id, value: id })),
];

const ALU_OPTIONS = Object.values(ALUOperation).map((op) => ({
  label: ALU_OP_LABELS[op],
  value: op,
}));

const BRANCH_OPTIONS: { label: string; value: BranchType }[] = [
  { label: "Next", value: BranchType.NEXT },
  { label: "Jump", value: BranchType.JUMP },
  { label: "If N", value: BranchType.IF_NEG },
  { label: "If Z", value: BranchType.IF_ZERO },
];

export function MicroMemoryEditor() {
  const microMemory = useSimulatorStore((s) => s.microMemory);
  const setMicroInstruction = useSimulatorStore((s) => s.setMicroInstruction);
  const loadMicroMemory = useSimulatorStore((s) => s.loadMicroMemory);
  const loadMainMemory = useSimulatorStore((s) => s.loadMainMemory);
  const mpc = useSimulatorStore(
    (s) => s.processor.registers[RegisterId.MPC],
  );
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFieldChange = (
    address: number,
    field: keyof MicroInstruction,
    value: string | boolean | number,
  ) => {
    const current = microMemory[address];
    const updated = { ...current };

    switch (field) {
      case "busASource":
      case "busBSource":
      case "busCDest":
        updated[field] = (value === "" ? null : value) as RegisterId | null;
        break;
      case "aluOp":
        updated.aluOp = value as ALUOperation;
        break;
      case "memRead":
      case "memWrite":
        updated[field] = value as boolean;
        break;
      case "nextAddress":
        updated.nextAddress = Number(value);
        break;
      case "branchType":
        updated.branchType = value as BranchType;
        break;
    }

    setMicroInstruction(address, updated);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = reader.result as string;
      loadMicroMemory(parseMMM(content));
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const handleClear = () => {
    loadMicroMemory(
      Array(64)
        .fill(null)
        .map(() => ({ ...EMPTY_MICRO_INSTRUCTION })),
    );
  };

  const isEmpty = (instr: MicroInstruction) =>
    !instr.busASource &&
    !instr.busBSource &&
    !instr.busCDest &&
    !instr.memRead &&
    !instr.memWrite &&
    instr.branchType === BranchType.NEXT;

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="flex gap-2 p-3 border-b border-border">
        <select
          onChange={(e) => {
            const idx = Number(e.target.value);
            if (Number.isNaN(idx)) return;
            const sample = SAMPLE_PROGRAMS[idx];
            loadMicroMemory(sample.microMemory);
            loadMainMemory(sample.mainMemory);
          }}
          defaultValue=""
          className="px-2 py-1.5 text-xs rounded-lg border border-border bg-surface-elevated text-text-secondary hover:text-text-primary hover:border-border-strong transition-colors cursor-pointer"
        >
          <option value="" disabled>
            Exemples…
          </option>
          {SAMPLE_PROGRAMS.map((p, i) => (
            <option key={p.name} value={i} className="bg-surface">
              {p.name} — {p.description}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="px-3 py-1.5 text-xs rounded-lg border border-border bg-surface-elevated text-text-secondary hover:text-text-primary hover:border-border-strong transition-colors"
        >
          Import .mmm
        </button>
        <button
          type="button"
          onClick={handleClear}
          className="px-3 py-1.5 text-xs rounded-lg border border-border bg-surface-elevated text-text-secondary hover:text-accent-rose hover:border-accent-rose/30 transition-colors"
        >
          Clear
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".mmm"
          onChange={handleImport}
          className="hidden"
        />
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto">
        <motion.table
          className="w-full text-xs font-mono"
          variants={listVariants}
          initial="hidden"
          animate="visible"
        >
          <thead>
            <tr className="text-text-muted border-b border-border sticky top-0 bg-surface-elevated z-10">
              <th className="px-2 py-2 text-left w-10">#</th>
              <th className="px-1 py-2 text-left">A→</th>
              <th className="px-1 py-2 text-left">B→</th>
              <th className="px-1 py-2 text-left">→C</th>
              <th className="px-1 py-2 text-left">ALU</th>
              <th className="px-1 py-2 text-center">R</th>
              <th className="px-1 py-2 text-center">W</th>
              <th className="px-1 py-2 text-left">Br</th>
              <th className="px-1 py-2 text-left">Addr</th>
            </tr>
          </thead>
          <tbody>
            {microMemory.map((instr, addr) => {
              const isCurrent = addr === mpc;
              const empty = isEmpty(instr);
              return (
                <motion.tr
                  key={addr}
                  variants={mountVariants}
                  className={`border-b border-border/50 transition-colors ${
                    isCurrent
                      ? "bg-accent-violet/10"
                      : empty
                        ? "opacity-40"
                        : "hover:bg-surface-hover"
                  }`}
                >
                  <td
                    className={`px-2 py-1 font-semibold ${isCurrent ? "text-accent-violet" : "text-text-muted"}`}
                  >
                    {isCurrent ? "▸" : ""}{addr.toString().padStart(2, "0")}
                  </td>
                  <td className="px-1 py-1">
                    <MiniSelect
                      options={REG_OPTIONS}
                      value={instr.busASource ?? ""}
                      onChange={(v) =>
                        handleFieldChange(addr, "busASource", v)
                      }
                    />
                  </td>
                  <td className="px-1 py-1">
                    <MiniSelect
                      options={REG_OPTIONS}
                      value={instr.busBSource ?? ""}
                      onChange={(v) =>
                        handleFieldChange(addr, "busBSource", v)
                      }
                    />
                  </td>
                  <td className="px-1 py-1">
                    <MiniSelect
                      options={REG_OPTIONS}
                      value={instr.busCDest ?? ""}
                      onChange={(v) =>
                        handleFieldChange(addr, "busCDest", v)
                      }
                    />
                  </td>
                  <td className="px-1 py-1">
                    <MiniSelect
                      options={ALU_OPTIONS}
                      value={instr.aluOp}
                      onChange={(v) =>
                        handleFieldChange(addr, "aluOp", v)
                      }
                    />
                  </td>
                  <td className="px-1 py-1 text-center">
                    <input
                      type="checkbox"
                      checked={instr.memRead}
                      onChange={(e) =>
                        handleFieldChange(addr, "memRead", e.target.checked)
                      }
                      className="accent-accent-emerald"
                    />
                  </td>
                  <td className="px-1 py-1 text-center">
                    <input
                      type="checkbox"
                      checked={instr.memWrite}
                      onChange={(e) =>
                        handleFieldChange(addr, "memWrite", e.target.checked)
                      }
                      className="accent-accent-rose"
                    />
                  </td>
                  <td className="px-1 py-1">
                    <MiniSelect
                      options={BRANCH_OPTIONS}
                      value={instr.branchType}
                      onChange={(v) =>
                        handleFieldChange(addr, "branchType", v)
                      }
                    />
                  </td>
                  <td className="px-1 py-1">
                    <input
                      type="number"
                      min={0}
                      max={63}
                      value={instr.nextAddress}
                      onChange={(e) =>
                        handleFieldChange(
                          addr,
                          "nextAddress",
                          parseInt(e.target.value) || 0,
                        )
                      }
                      className="w-10 bg-transparent border border-border rounded px-1 py-0.5 text-center text-text-primary focus:border-accent-violet focus:outline-none"
                    />
                  </td>
                </motion.tr>
              );
            })}
          </tbody>
        </motion.table>
      </div>
    </div>
  );
}

function MiniSelect({
  options,
  value,
  onChange,
}: {
  options: { label: string; value: string }[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="bg-transparent border border-border rounded px-1 py-0.5 text-text-primary text-xs focus:border-accent-violet focus:outline-none cursor-pointer appearance-none"
    >
      {options.map((opt) => (
        <option key={opt.value} value={opt.value} className="bg-surface">
          {opt.label}
        </option>
      ))}
    </select>
  );
}
