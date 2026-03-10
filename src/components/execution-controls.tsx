import { motion } from "motion/react";
import {
  Play,
  Pause,
  SkipForward,
  FastForward,
  RotateCcw,
  Undo2,
  Zap,
  Gauge,
  Hand,
} from "lucide-react";
import { useSimulatorStore, type ExecutionSpeed } from "../store/use-simulator-store";
import { springs } from "../design/motion";
import { PHASE_LABELS } from "../domain/labels";

const SPEED_LABELS: Record<ExecutionSpeed, string> = {
  slow: "0.5×",
  normal: "1×",
  fast: "5×",
};

const SPEED_ORDER: ExecutionSpeed[] = ["slow", "normal", "fast"];

export function ExecutionControls() {
  const running = useSimulatorStore((s) => s.running);
  const halted = useSimulatorStore((s) => s.processor.halted);
  const phase = useSimulatorStore((s) => s.processor.currentPhase);
  const cycleCount = useSimulatorStore((s) => s.cycleCount);
  const speed = useSimulatorStore((s) => s.speed);
  const didacMode = useSimulatorStore((s) => s.didacMode);
  const historyIndex = useSimulatorStore((s) => s.historyIndex);

  const stepPhase = useSimulatorStore((s) => s.stepPhase);
  const stepMicro = useSimulatorStore((s) => s.stepMicroInstruction);
  const stepMacro = useSimulatorStore((s) => s.stepMacroInstruction);
  const run = useSimulatorStore((s) => s.run);
  const pause = useSimulatorStore((s) => s.pause);
  const reset = useSimulatorStore((s) => s.reset);
  const undo = useSimulatorStore((s) => s.undo);
  const setSpeed = useSimulatorStore((s) => s.setSpeed);
  const toggleDidac = useSimulatorStore((s) => s.toggleDidacMode);

  const cycleSpeed = () => {
    const idx = SPEED_ORDER.indexOf(speed);
    setSpeed(SPEED_ORDER[(idx + 1) % SPEED_ORDER.length]);
  };

  return (
    <div className="flex items-center gap-1.5 flex-wrap">
      {/* Phase step */}
      <ControlButton
        icon={<SkipForward size={14} />}
        label={`Phase (${PHASE_LABELS[phase]})`}
        onClick={stepPhase}
        disabled={halted || running}
      />

      {/* Micro step */}
      <ControlButton
        icon={<Zap size={14} />}
        label="μInstruction"
        onClick={stepMicro}
        disabled={halted || running}
      />

      {/* Macro step */}
      <ControlButton
        icon={<FastForward size={14} />}
        label="Instruction"
        onClick={stepMacro}
        disabled={halted || running}
      />

      <div className="w-px h-6 bg-border mx-1" />

      {/* Run / Pause */}
      {running ? (
        <ControlButton
          icon={<Pause size={14} />}
          label="Pause"
          onClick={pause}
          accent="amber"
        />
      ) : (
        <ControlButton
          icon={<Play size={14} />}
          label="Run"
          onClick={run}
          disabled={halted}
          accent="emerald"
        />
      )}

      {/* Speed */}
      <ControlButton
        icon={<Gauge size={14} />}
        label={SPEED_LABELS[speed]}
        onClick={cycleSpeed}
      />

      <div className="w-px h-6 bg-border mx-1" />

      {/* Undo */}
      <ControlButton
        icon={<Undo2 size={14} />}
        label="Undo"
        onClick={undo}
        disabled={historyIndex < 0}
      />

      {/* Reset */}
      <ControlButton
        icon={<RotateCcw size={14} />}
        label="Reset"
        onClick={reset}
      />

      <div className="w-px h-6 bg-border mx-1" />

      {/* Didac mode */}
      <ControlButton
        icon={<Hand size={14} />}
        label="Didac"
        onClick={toggleDidac}
        accent={didacMode ? "violet" : undefined}
        active={didacMode}
      />

      {/* Cycle counter */}
      <div className="ml-auto flex items-center gap-2 text-xs text-text-muted">
        <span>Cycles: {cycleCount}</span>
      </div>
    </div>
  );
}

function ControlButton({
  icon,
  label,
  onClick,
  disabled = false,
  accent,
  active = false,
}: {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  accent?: "emerald" | "amber" | "violet" | "rose";
  active?: boolean;
}) {
  const accentColors = {
    emerald: "text-accent-emerald border-accent-emerald/30",
    amber: "text-accent-amber border-accent-amber/30",
    violet: "text-accent-violet border-accent-violet/30",
    rose: "text-accent-rose border-accent-rose/30",
  };

  return (
    <motion.button
      onClick={onClick}
      disabled={disabled}
      whileTap={disabled ? undefined : { scale: 0.95 }}
      transition={springs.snappy}
      className={`
        flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs
        border transition-colors
        ${disabled ? "opacity-30 cursor-not-allowed" : "cursor-pointer"}
        ${
          accent && !disabled
            ? accentColors[accent]
            : active
              ? "text-text-primary border-border-strong bg-surface-hover"
              : "text-text-secondary border-border hover:text-text-primary hover:border-border-strong"
        }
      `}
    >
      {icon}
      <span>{label}</span>
    </motion.button>
  );
}
