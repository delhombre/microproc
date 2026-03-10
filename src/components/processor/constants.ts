import { RegisterId } from "../../domain/types";

export const W = 750;
export const H = 580;

// Colors for light theme
export const CL = {
  bg: "#ffffff",
  surface: "#f8f9fb",
  wire: "#d1d5db",
  wireActive: "#1f2937",
  border: "#e2e4e8",
  text: "#1a1c20",
  muted: "#9ca3af",
  label: "#6b7280",
  regFill: "#eff6ff",
  regStroke: "#93c5fd",
  regText: "#1d4ed8",
  specialFill: "#f5f3ff",
  specialStroke: "#c4b5fd",
  specialText: "#6d28d9",
  bus1: "#059669",
  bus1Bg: "#d1fae5",
  bus2: "#d97706",
  bus2Bg: "#fef3c7",
  bus3: "#e11d48",
  bus3Bg: "#ffe4e6",
  adderFill: "#fef9c3",
  adderStroke: "#ca8a04",
  memFill: "#f3e8ff",
  memStroke: "#a78bfa",
  gateOn: "#059669",
  gateOff: "#d1d5db",
  mirFill: "#f0fdf4",
  mirStroke: "#86efac",
  flagOn: "#dc2626",
  flagOff: "#e5e7eb",
};

// Left column: registers + blocks
export const LX = 20;
export const LW = 90;
export const LH = 36;

// Bus columns
export const B1X = 480;
export const B2X = 570;

// Register Y positions (compact vertical stack)
export const REG_POSITIONS: { id: RegisterId; y: number; type: "gp" | "sp" }[] = [
  { id: RegisterId.A, y: 15, type: "gp" },
  { id: RegisterId.B, y: 57, type: "gp" },
  { id: RegisterId.C, y: 99, type: "gp" },
  { id: RegisterId.D, y: 141, type: "gp" },
  { id: RegisterId.ONE, y: 183, type: "sp" },
  { id: RegisterId.MPC, y: 235, type: "sp" },
  { id: RegisterId.MDR, y: 365, type: "sp" },
  { id: RegisterId.MAR, y: 460, type: "sp" },
];
