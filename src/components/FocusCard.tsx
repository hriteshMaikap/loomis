import { useState, type FormEvent } from "react";
import { Pencil, Plus } from "lucide-react";
import { useNavigate } from "react-router";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import type { Project, ProjectMode } from "@/data/types";
import { cn } from "@/lib/utils";
import { useLoom } from "@/store/useLoom";

const blank = (): Project => ({ id: `p-${Date.now().toString(36)}`, label: "", mode: "building", goal: "", problem: "", constraints: [], seeds: [] });
const field = "w-full rounded-md border border-hairline-2 bg-black/30 px-3 py-2 text-[14px] text-ink outline-none placeholder:text-ink-3 focus:border-gold/60";

function Editor({ start, isNew, onClose }: { start: Project; isNew: boolean; onClose: () => void }) {
  const save = useLoom((s) => s.saveProject);
  const nav = useNavigate();
  const [p, setP] = useState(start);
  const [limits, setLimits] = useState(start.constraints.join("\n"));
  const submit = (e: FormEvent) => {
    e.preventDefault();
    save({ ...p, label: p.label.trim(), goal: p.goal.trim(), problem: p.problem.trim(), constraints: limits.split("\n").map((x) => x.trim()).filter(Boolean) });
    if (isNew) nav(`/loom/${p.id}`);
    onClose();
  };
  const input = (key: "label" | "goal" | "problem", title: string, placeholder: string, required = true) => (
    <label className="block"><span className="head mb-1.5 block text-[12.5px]">{title}</span>
      <input className={field} required={required} value={p[key]} placeholder={placeholder} onChange={(e) => setP({ ...p, [key]: e.target.value })} />
    </label>
  );
  return (
    <form onSubmit={submit} className="space-y-4">
      {input("label", "Project", "Running club")}
      <fieldset>
        <legend className="head mb-1.5 text-[12.5px]">I am</legend>
        <div className="flex gap-1.5">
          {(["learning", "building"] as ProjectMode[]).map((m) => (
            <button key={m} type="button" aria-pressed={p.mode === m} onClick={() => setP({ ...p, mode: m })} className={cn("rounded-md border px-3 py-1.5 text-[13px] capitalize", p.mode === m ? "border-gold/60 bg-gold/10 text-ink" : "border-hairline-2 text-ink-2")}>{m}</button>
          ))}
        </div>
      </fieldset>
      {input("goal", "Goal", "What you want to have at the end")}
      {input("problem", "Current problem", "What is in the way right now", false)}
      <label className="block"><span className="head mb-1.5 block text-[12.5px]">Limits, one per line</span>
        <textarea className={cn(field, "h-20 resize-none")} value={limits} onChange={(e) => setLimits(e.target.value)} />
      </label>
      <div className="flex justify-end gap-2"><button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button><button type="submit" className="btn btn-gold">{isNew ? "Start project" : "Save focus"}</button></div>
    </form>
  );
}

export function FocusDialog({ project, isNew, open, onOpenChange }: { project?: Project; isNew?: boolean; open: boolean; onOpenChange: (o: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-hairline-2 bg-[#0b0d14] sm:max-w-[520px]">
        <DialogTitle className="head text-[18px]">{isNew ? "New project" : "Your focus"}</DialogTitle>
        <DialogDescription className="text-[13px] text-ink-2">This decides what gets picked from your memory. Change it whenever it stops being true.</DialogDescription>
        {open ? <Editor start={project ?? blank()} isNew={!!isNew} onClose={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

export function FocusCard({ project }: { project: Project }) {
  const [edit, setEdit] = useState<"edit" | "new" | null>(null);
  return (
    <section aria-label="Focus" className="panel relative !border-l-gold px-5 py-4">
      <div className="flex items-start justify-between gap-6">
        <div className="min-w-0">
          <p className="text-[12.5px] text-ink-3"><span className="capitalize">{project.mode}</span> towards</p>
          <p className="mt-0.5 text-[17px] font-semibold text-ink">{project.goal}</p>
          {project.problem ? <p className="mt-1.5 text-[14px] text-ink-2">{project.problem}</p> : null}
          {project.constraints.length ? <p className="mt-1 text-[12.5px] text-ink-3">{project.constraints.join("  ·  ")}</p> : null}
        </div>
        <div className="flex shrink-0 gap-2">
          <button type="button" className="btn btn-ghost !h-8 !px-3 !text-[13px]" onClick={() => setEdit("edit")}><Pencil className="size-3.5" />Edit focus</button>
          <button type="button" className="btn btn-ghost !h-8 !px-3 !text-[13px]" onClick={() => setEdit("new")}><Plus className="size-3.5" />New project</button>
        </div>
      </div>
      <FocusDialog key={edit ?? "closed"} project={edit === "edit" ? project : undefined} isNew={edit === "new"} open={edit !== null} onOpenChange={(o) => !o && setEdit(null)} />
    </section>
  );
}
