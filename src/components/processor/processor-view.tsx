import { useState } from "react";
import { motion } from "motion/react";
import { RegisterId } from "../../domain/types";
import { ALU_OP_LABELS } from "../../domain/labels";
import { wordToHex } from "../../domain/word";
import { useSimulatorStore } from "../../store/use-simulator-store";
import { springs, mountVariants } from "../../design/motion";
import { W, H, CL, LX, LW, REG_POSITIONS } from "./constants";
import { RegisterBlock } from "./register-block";
import { BusColumn } from "./bus-column";
import { ALUBlock } from "./alu-block";
import { MemoryBlock } from "./memory-block";
import { StatusBar } from "./status-bar";
import { RegisterEditor } from "./register-editor";

export function ProcessorView() {
  const processor = useSimulatorStore((s) => s.processor);
  const didacMode = useSimulatorStore((s) => s.didacMode);
  const setRegister = useSimulatorStore((s) => s.setRegister);
  const cycleCount = useSimulatorStore((s) => s.cycleCount);
  const { registers, busA, busB, busC, currentMIR, currentPhase, flags } = processor;

  const srcA = processor.activeBusASource;
  const srcB = processor.activeBusBSource;
  const dst = processor.activeBusCDest;

  const [editingReg, setEditingReg] = useState<RegisterId | null>(null);

  const handleClick = (id: RegisterId) => {
    if (!didacMode || id === RegisterId.ONE) return;
    setEditingReg(id);
  };

  const handleEditSubmit = (value: string) => {
    if (editingReg === null) return;
    const v = parseInt(value, 16);
    if (!isNaN(v)) setRegister(editingReg, v);
    setEditingReg(null);
  };

  const editingY = editingReg
    ? REG_POSITIONS.find((r) => r.id === editingReg)?.y ?? 0
    : 0;

  return (
    <motion.div
      className="flex-1 flex items-center justify-center p-3"
      variants={mountVariants}
      initial="hidden"
      animate="visible"
      transition={springs.gentle}
    >
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-full" style={{ fontFamily: "inherit" }}>
        {/* Background */}
        <rect x={0} y={0} width={W} height={H} rx={12} fill={CL.surface} />

        {/* Buses */}
        <BusColumn x={480} label="Bus 1" value={busA} activeColor={CL.bus1} bgColor={CL.bus1Bg} />
        <BusColumn x={570} label="Bus 2" value={busB} activeColor={CL.bus2} bgColor={CL.bus2Bg} />

        {/* Registers */}
        {REG_POSITIONS.map(({ id, y, type }) => (
          <RegisterBlock
            key={id}
            id={id}
            y={y}
            type={type}
            value={registers[id]}
            isSrcA={srcA === id}
            isSrcB={srcB === id}
            isDst={dst === id}
            didacMode={didacMode}
            onClick={() => handleClick(id)}
          />
        ))}

        {/* Inline register editor */}
        {editingReg && (
          <RegisterEditor
            x={LX}
            y={editingY}
            width={LW}
            initialValue={wordToHex(registers[editingReg])}
            onSubmit={handleEditSubmit}
            onCancel={() => setEditingReg(null)}
          />
        )}

        {/* Micro-memory block */}
        <MemoryBlock x={145} y={225} label="Micro-mémoire" sublabel="64 × 24 bits" />
        <line
          x1={LX + LW}
          y1={253}
          x2={145}
          y2={248}
          stroke={CL.muted}
          strokeWidth={1}
          strokeDasharray="3 2"
          markerEnd="url(#arrowGray)"
        />

        {/* MIR */}
        <rect x={145} y={278} width={220} height={32} rx={6} fill={CL.mirFill} stroke={CL.mirStroke} strokeWidth={1} />
        <text x={153} y={292} fontSize={8} fontWeight={700} fill={CL.label}>MIR</text>
        <text x={180} y={303} fontSize={9} fontWeight={500} fill={CL.text}>
          {currentMIR.busASource ?? "—"} → {ALU_OP_LABELS[currentMIR.aluOp]} → {currentMIR.busCDest ?? "—"}
          {currentMIR.memRead ? " R" : ""}
          {currentMIR.memWrite ? " W" : ""}
        </text>

        {/* Flags */}
        <rect
          x={145} y={318} width={50} height={22} rx={4}
          fill={flags.zero ? "#dcfce7" : "#f9fafb"}
          stroke={flags.zero ? "#16a34a" : CL.border}
          strokeWidth={flags.zero ? 1.5 : 1}
        />
        <text x={170} y={333} textAnchor="middle" fontSize={9} fontWeight={700} fill={flags.zero ? "#16a34a" : CL.muted}>
          Z={flags.zero ? "1" : "0"}
        </text>
        <rect
          x={203} y={318} width={50} height={22} rx={4}
          fill={flags.negative ? "#fee2e2" : "#f9fafb"}
          stroke={flags.negative ? CL.flagOn : CL.border}
          strokeWidth={flags.negative ? 1.5 : 1}
        />
        <text x={228} y={333} textAnchor="middle" fontSize={9} fontWeight={700} fill={flags.negative ? CL.flagOn : CL.muted}>
          N={flags.negative ? "1" : "0"}
        </text>

        {/* Main memory block */}
        <MemoryBlock x={145} y={380} label="Mémoire princ." sublabel="256 × 16 bits" />
        <line
          x1={LX + LW}
          y1={478}
          x2={145}
          y2={405}
          stroke={CL.muted}
          strokeWidth={1}
          strokeDasharray="3 2"
          markerEnd="url(#arrowGray)"
        />

        {/* ALU */}
        <ALUBlock busA={busA} busB={busB} busC={busC} aluOpLabel={ALU_OP_LABELS[currentMIR.aluOp]} />

        {/* Bus 3 (horizontal result bus) */}
        <rect
          x={5} y={533} width={W - 10} height={20} rx={6}
          fill={busC !== null ? CL.bus3Bg : "#f9fafb"}
          stroke={busC !== null ? CL.bus3 : CL.border}
          strokeWidth={busC !== null ? 2 : 1}
        />
        <text x={W / 2} y={547} textAnchor="middle" fontSize={10} fontWeight={700} fill={busC !== null ? CL.bus3 : CL.muted}>
          Bus 3 {busC !== null ? `← ${wordToHex(busC)}` : "(résultat)"}
        </text>

        {/* Status bar */}
        <StatusBar phase={currentPhase} cycleCount={cycleCount} halted={processor.halted} />

        {/* Arrow marker definitions */}
        <defs>
          <marker id="arrowGray" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto">
            <path d="M 0 0 L 8 3 L 0 6 Z" fill={CL.muted} />
          </marker>
        </defs>
      </svg>
    </motion.div>
  );
}
