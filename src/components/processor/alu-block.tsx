import { wordToHex } from "../../domain/word";
import { CL, B1X, B2X } from "./constants";

export function ALUBlock({
  busA,
  busB,
  busC,
  aluOpLabel,
}: {
  busA: number | null;
  busB: number | null;
  busC: number | null;
  aluOpLabel: string;
}) {
  return (
    <>
      {/* Trapezoid */}
      <path
        d="M 440 465 L 610 465 L 590 510 L 460 510 Z"
        fill={busC !== null ? CL.adderFill : "#fafafa"}
        stroke={busC !== null ? CL.adderStroke : CL.border}
        strokeWidth={busC !== null ? 2 : 1}
      />
      <text x={525} y={483} textAnchor="middle" fontSize={11} fontWeight={800} fill={CL.adderStroke}>
        ADDER
      </text>
      <text x={525} y={503} textAnchor="middle" fontSize={11} fontWeight={600} fill={CL.text}>
        {aluOpLabel}
        {busC !== null ? ` = ${wordToHex(busC)}` : ""}
      </text>

      {/* Bus1 → Adder input */}
      <line
        x1={B1X}
        y1={460}
        x2={470}
        y2={465}
        stroke={busA !== null ? CL.bus1 : CL.wire}
        strokeWidth={busA !== null ? 2 : 1}
      />
      {/* Bus2 → Adder input */}
      <line
        x1={B2X}
        y1={460}
        x2={580}
        y2={465}
        stroke={busB !== null ? CL.bus2 : CL.wire}
        strokeWidth={busB !== null ? 2 : 1}
      />
      {/* Adder → Bus 3 */}
      <line
        x1={525}
        y1={510}
        x2={525}
        y2={540}
        stroke={busC !== null ? CL.bus3 : CL.wire}
        strokeWidth={busC !== null ? 2.5 : 1}
      />
    </>
  );
}
