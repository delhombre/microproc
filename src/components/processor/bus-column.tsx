import { wordToHex } from "../../domain/word";
import { CL } from "./constants";

export function BusColumn({
  x,
  label,
  value,
  activeColor,
  bgColor,
}: {
  x: number;
  label: string;
  value: number | null;
  activeColor: string;
  bgColor: string;
}) {
  return (
    <>
      <rect
        x={x - 14}
        y={5}
        width={28}
        height={455}
        rx={6}
        fill={value !== null ? bgColor : "#f3f4f6"}
        stroke={value !== null ? activeColor : CL.border}
        strokeWidth={1.5}
      />
      <text
        x={x}
        y={20}
        textAnchor="middle"
        fontSize={9}
        fontWeight={700}
        fill={value !== null ? activeColor : CL.muted}
      >
        {label}
      </text>
      {value !== null && (
        <text
          x={x}
          y={450}
          textAnchor="middle"
          fontSize={10}
          fontWeight={700}
          fill={activeColor}
        >
          {wordToHex(value)}
        </text>
      )}
    </>
  );
}
