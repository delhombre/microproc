import { CL } from "./constants";

export function MemoryBlock({
  x,
  y,
  label,
  sublabel,
}: {
  x: number;
  y: number;
  label: string;
  sublabel: string;
}) {
  return (
    <>
      <rect
        x={x}
        y={y}
        width={120}
        height={40}
        rx={6}
        fill={CL.memFill}
        stroke={CL.memStroke}
        strokeWidth={1}
        strokeDasharray="5 3"
      />
      <text
        x={x + 60}
        y={y + 18}
        textAnchor="middle"
        fontSize={9}
        fontWeight={700}
        fill={CL.specialText}
      >
        {label}
      </text>
      <text
        x={x + 60}
        y={y + 33}
        textAnchor="middle"
        fontSize={8}
        fill={CL.muted}
      >
        {sublabel}
      </text>
    </>
  );
}
