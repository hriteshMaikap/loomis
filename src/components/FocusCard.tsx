import type { ReactNode } from "react";
import type { Project } from "@/data/types";

/** What a loom is for right now. `action` is where the loom's own edit button goes. */
export function FocusCard({ project, action }: { project: Project; action?: ReactNode }) {
  return (
    <section aria-label="Focus" className="panel relative !border-l-gold px-5 py-4">
      <div className="flex items-start justify-between gap-6">
        <div className="min-w-0">
          <p className="text-[12.5px] text-ink-3">Working towards</p>
          <p className="mt-0.5 text-[17px] font-semibold text-ink">{project.goal || "No goal yet"}</p>
          {project.problem ? <p className="mt-1.5 text-[14px] text-ink-2">{project.problem}</p> : null}
          {project.constraints.length ? <p className="mt-1 text-[12.5px] text-ink-3">{project.constraints.join("  ·  ")}</p> : null}
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
    </section>
  );
}
