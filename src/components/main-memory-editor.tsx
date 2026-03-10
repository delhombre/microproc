import { MACRO_OP_LABELS } from "../domain/labels";
import { wordToHex } from "../domain/word";
import { motion } from "motion/react";
import { useSimulatorStore } from "../store/use-simulator-store";
import {
  RegisterId,


} from "../domain/types";
import { listVariants, mountVariants } from "../design/motion";
import { useRef, useState } from "react";
import { parsePMM } from "../infrastructure/parsers";

export function MainMemoryEditor() {
  const mainMemory = useSimulatorStore((s) => s.mainMemory);
  const setMainMemoryWord = useSimulatorStore((s) => s.setMainMemoryWord);
  const loadMainMemory = useSimulatorStore((s) => s.loadMainMemory);
  const mar = useSimulatorStore(
    (s) => s.processor.registers[RegisterId.MAR],
  );
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [visibleRows, setVisibleRows] = useState(32);

  const handleValueChange = (address: number, hexValue: string) => {
    const parsed = parseInt(hexValue, 16);
    if (!isNaN(parsed)) {
      setMainMemoryWord(address, parsed);
    }
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = reader.result as string;
      loadMainMemory(parsePMM(content));
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const handleClear = () => {
    loadMainMemory(Array(256).fill(0));
  };

  const decodeMacro = (value: number): string => {
    const opcode = (value >> 12) & 0xf;
    return MACRO_OP_LABELS[opcode] ?? "";
  };

  const decodeArg = (value: number): number => {
    return value & 0x0fff;
  };

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="flex gap-2 p-3 border-b border-border">
        <button
          onClick={() => fileInputRef.current?.click()}
          className="px-3 py-1.5 text-xs rounded-lg border border-border bg-surface-elevated text-text-secondary hover:text-text-primary hover:border-border-strong transition-colors"
        >
          Import .pmm
        </button>
        <button
          onClick={handleClear}
          className="px-3 py-1.5 text-xs rounded-lg border border-border bg-surface-elevated text-text-secondary hover:text-accent-rose hover:border-accent-rose/30 transition-colors"
        >
          Clear
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".pmm"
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
              <th className="px-2 py-2 text-left w-12">Addr</th>
              <th className="px-2 py-2 text-left w-16">Hex</th>
              <th className="px-2 py-2 text-left">Cmd</th>
              <th className="px-2 py-2 text-right">Arg</th>
            </tr>
          </thead>
          <tbody>
            {mainMemory.slice(0, visibleRows).map((value, addr) => {
              const isCurrent = addr === (mar & 0xffff);
              const macro = decodeMacro(value);
              return (
                <motion.tr
                  key={addr}
                  variants={mountVariants}
                  className={`border-b border-border/50 transition-colors ${
                    isCurrent
                      ? "bg-accent-blue/10"
                      : value !== 0
                        ? "hover:bg-surface-hover"
                        : "opacity-40"
                  }`}
                >
                  <td
                    className={`px-2 py-1 font-semibold ${
                      isCurrent ? "text-accent-blue" : "text-text-muted"
                    }`}
                  >
                    {isCurrent && "▸"}
                    {wordToHex(addr)}
                  </td>
                  <td className="px-2 py-1">
                    <input
                      type="text"
                      value={wordToHex(value)}
                      onChange={(e) =>
                        handleValueChange(addr, e.target.value)
                      }
                      className="w-14 bg-transparent border border-border rounded px-1 py-0.5 text-text-primary font-mono focus:border-accent-blue focus:outline-none"
                      maxLength={4}
                    />
                  </td>
                  <td className="px-2 py-1 text-accent-emerald">
                    {macro}
                  </td>
                  <td className="px-2 py-1 text-right text-text-secondary">
                    {macro ? decodeArg(value) : ""}
                  </td>
                </motion.tr>
              );
            })}
          </tbody>
        </motion.table>

        {visibleRows < mainMemory.length && (
          <button
            onClick={() => setVisibleRows((r) => Math.min(r + 32, mainMemory.length))}
            className="w-full py-2 text-xs text-text-muted hover:text-text-secondary transition-colors"
          >
            Show more ({mainMemory.length - visibleRows} remaining)
          </button>
        )}
      </div>
    </div>
  );
}
