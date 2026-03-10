import type { Phase } from "../../domain/types";
import { PHASE_LABELS } from "../../domain/labels";
import { CL, W } from "./constants";

export function StatusBar({
  phase,
  cycleCount,
  halted,
}: {
  phase: Phase;
  cycleCount: number;
  halted: boolean;
}) {
  return (
    <>
      <rect x={5} y={558} width={W - 10} height={18} rx={4} fill={CL.bg} stroke={CL.border} />
      <text x={15} y={571} fontSize={9} fill={CL.label}>
        Phase:{" "}
        <tspan fontWeight={700} fill={CL.text}>
          {PHASE_LABELS[phase]}
        </tspan>
        {"    "}Cycles:{" "}
        <tspan fontWeight={700} fill={CL.text}>
          {cycleCount}
        </tspan>
        {halted && (
          <tspan fontWeight={800} fill={CL.bus3}>
            {"    "}HALTED
          </tspan>
        )}
      </text>
    </>
  );
}
