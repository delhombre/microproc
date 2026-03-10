import { motion } from "motion/react";
import type { RegisterId } from "../../domain/types";
import { wordToHex } from "../../domain/word";
import { springs } from "../../design/motion";
import { CL, LX, LW, LH, B1X, B2X } from "./constants";
import { GateSVG } from "./gate-svg";

export function RegisterBlock({
  id,
  y,
  type,
  value,
  isSrcA,
  isSrcB,
  isDst,
  didacMode,
  onClick,
}: {
  id: RegisterId;
  y: number;
  type: "gp" | "sp";
  value: number;
  isSrcA: boolean;
  isSrcB: boolean;
  isDst: boolean;
  didacMode: boolean;
  onClick: () => void;
}) {
  const isGp = type === "gp";
  const fill = isGp ? CL.regFill : CL.specialFill;
  const stroke = isGp ? CL.regStroke : CL.specialStroke;
  const textColor = isGp ? CL.regText : CL.specialText;
  const isActive = isSrcA || isSrcB || isDst;
  const midY = y + LH / 2;

  return (
    <g>
      {/* Register box */}
      <motion.rect
        x={LX}
        y={y}
        width={LW}
        height={LH}
        rx={6}
        fill={isActive ? (isGp ? "#dbeafe" : "#ede9fe") : fill}
        stroke={isActive ? (isGp ? "#3b82f6" : "#8b5cf6") : stroke}
        strokeWidth={isActive ? 2 : 1}
        style={{ cursor: didacMode ? "pointer" : "default" }}
        onClick={onClick}
        animate={{ strokeWidth: isActive ? 2 : 1 }}
        transition={springs.snappy}
      />
      <text x={LX + 8} y={y + 14} fontSize={9} fontWeight={700} fill={textColor}>
        {id}
      </text>
      <text x={LX + 8} y={y + 28} fontSize={12} fontWeight={600} fill={CL.text}>
        {wordToHex(value)}
      </text>

      {/* Wire to Bus 1 */}
      <line
        x1={LX + LW}
        y1={midY - 3}
        x2={B1X - 14}
        y2={midY - 3}
        stroke={isSrcA ? CL.bus1 : CL.wire}
        strokeWidth={isSrcA ? 2 : 0.7}
      />
      <GateSVG x={LX + LW + 30} y={midY - 3} active={isSrcA} color={CL.bus1} />
      {isSrcA && (
        <text x={LX + LW + 55} y={midY - 9} fontSize={7} fontWeight={700} fill={CL.bus1}>
          {id}→B1
        </text>
      )}

      {/* Wire to Bus 2 */}
      <line
        x1={LX + LW}
        y1={midY + 3}
        x2={B2X - 14}
        y2={midY + 3}
        stroke={isSrcB ? CL.bus2 : CL.wire}
        strokeWidth={isSrcB ? 2 : 0.7}
      />
      <GateSVG x={LX + LW + 60} y={midY + 3} active={isSrcB} color={CL.bus2} />
      {isSrcB && (
        <text x={LX + LW + 85} y={midY - 3} fontSize={7} fontWeight={700} fill={CL.bus2}>
          {id}→B2
        </text>
      )}

      {/* Return wire from Bus 3 */}
      {isDst && (
        <>
          <line x1={LX} y1={midY} x2={LX} y2={540} stroke={CL.bus3} strokeWidth={2} />
          <GateSVG x={LX} y={midY + 20} active color={CL.bus3} />
          <text x={LX + 6} y={midY + 26} fontSize={7} fontWeight={700} fill={CL.bus3}>
            B3→{id}
          </text>
        </>
      )}
    </g>
  );
}
