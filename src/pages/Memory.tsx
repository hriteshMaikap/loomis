import { useState } from "react";
import { motion } from "motion/react";
import { MemoryGraph } from "@/components/MemoryGraph";
import { MemoryTiers } from "@/components/MemoryTiers";
import { Telemetry } from "@/components/Telemetry";
import { cn } from "@/lib/utils";

const VIEWS = ["Graph", "Memory tiers", "Telemetry"] as const;

export default function Memory() {
  const [view, setView] = useState<(typeof VIEWS)[number]>("Graph");
  return (
    <div className="flex h-full flex-col">
      <div role="tablist" aria-label="Memory view" className="absolute top-5 left-8 z-20 flex rounded-lg border border-hairline-2 bg-[#0b0d14] p-1">
        {VIEWS.map((v) => (
          <button key={v} role="tab" type="button" aria-selected={v === view} onClick={() => setView(v)} className={cn("relative rounded-md px-4 py-1.5 text-[13px] font-semibold transition-colors", v === view ? "text-ink" : "text-ink-3 hover:text-ink")}>
            {v === view ? <motion.span layoutId="memview" className="absolute inset-0 rounded-md bg-white/[.12]" /> : null}<span className="relative">{v}</span>
          </button>
        ))}
      </div>
      <motion.div key={view} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }} className="min-h-0 flex-1">
        {view === "Graph" ? <MemoryGraph /> : view === "Memory tiers" ? <MemoryTiers /> : <Telemetry />}
      </motion.div>
    </div>
  );
}
