import { motion } from "motion/react";
import { springs } from "../../design/motion";
import { CL } from "./constants";

export function GateSVG({
  x,
  y,
  active,
  color,
}: {
  x: number;
  y: number;
  active: boolean;
  color: string;
}) {
  return (
    <g>
      <motion.path
        d={`M ${x - 5} ${y - 5} L ${x + 5} ${y} L ${x - 5} ${y + 5} Z`}
        fill={active ? color : CL.gateOff}
        stroke={active ? color : CL.gateOff}
        strokeWidth={1}
        animate={{ fill: active ? color : CL.gateOff }}
        transition={springs.snappy}
      />
    </g>
  );
}
