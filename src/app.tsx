import { motion } from "motion/react";
import { Cpu } from "lucide-react";
import { ProcessorView } from "./components/processor";
import { MicroMemoryEditor } from "./components/micro-memory-editor";
import { MainMemoryEditor } from "./components/main-memory-editor";
import { ExecutionControls } from "./components/execution-controls";
import { useSimulatorStore } from "./store/use-simulator-store";
import { springs, mountVariants } from "./design/motion";

export default function App() {
  const activeTab = useSimulatorStore((s) => s.activeTab);
  const setActiveTab = useSimulatorStore((s) => s.setActiveTab);

  return (
    <div className="h-screen flex flex-col overflow-hidden">
      {/* ─── Header ──────────────────────────────────────────── */}
      <motion.header
        className="flex items-center gap-3 px-4 py-3 border-b border-border bg-surface-elevated"
        variants={mountVariants}
        initial="hidden"
        animate="visible"
        transition={springs.gentle}
      >
        <div className="flex items-center gap-2">
          <div className="flex size-8 items-center justify-center rounded-lg border border-border bg-surface-elevated">
            <Cpu size={16} className="text-accent-violet" />
          </div>
          <div>
            <h1 className="text-sm font-semibold text-text-primary">
              MicroProc
            </h1>
            <p className="text-[10px] text-text-muted">
              Simulateur de microprogrammes
            </p>
          </div>
        </div>

        <div className="flex-1 flex justify-center overflow-x-auto">
          <ExecutionControls />
        </div>
      </motion.header>

      {/* ─── Main content ────────────────────────────────────── */}
      <div className="flex-1 flex min-h-0">
        {/* Processor schematic */}
        <div className="flex-1 min-w-0 flex flex-col">
          <ProcessorView />
        </div>

        {/* Right panel: Memory editors */}
        <motion.div
          className="w-[360px] shrink-0 border-l border-border flex flex-col"
          variants={mountVariants}
          initial="hidden"
          animate="visible"
          transition={{ ...springs.gentle, delay: 0.1 }}
        >
          {/* Tabs */}
          <div className="flex border-b border-border relative">
            <TabButton
              label="Micro-mémoire"
              active={activeTab === "micro"}
              onClick={() => setActiveTab("micro")}
            />
            <TabButton
              label="Mémoire principale"
              active={activeTab === "main"}
              onClick={() => setActiveTab("main")}
            />
          </div>

          {/* Tab content */}
          <div className="flex-1 min-h-0 overflow-hidden">
            {activeTab === "micro" ? (
              <MicroMemoryEditor />
            ) : (
              <MainMemoryEditor />
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}

function TabButton({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`
        relative flex-1 px-4 py-2.5 text-xs font-medium transition-colors
        ${active ? "text-text-primary" : "text-text-muted hover:text-text-secondary"}
      `}
    >
      {label}
      {active && (
        <motion.div
          layoutId="activeTab"
          className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent-violet"
          transition={springs.default}
        />
      )}
    </button>
  );
}
