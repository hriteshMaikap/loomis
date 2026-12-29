import { useState, type FormEvent } from "react";
import { Plus } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { createLoom, type LoomOverview, type Problem } from "@/lib/looms";

const field = "w-full rounded-md border border-hairline-2 bg-black/30 px-3 py-2 text-[14px] text-ink outline-none placeholder:text-ink-3 focus:border-gold/60";
const FAILED: Record<Problem, string> = {
  backend: "The loomis backend isn't running, so this wasn't saved. Start it, then try again.",
  database: "The database isn't answering, so this wasn't saved. Start PostgreSQL, then try again.",
  unknown: "This couldn't be saved. The reason is in the terminal where loomis is running.",
};

function Form({ looms, onCreated }: { looms: LoomOverview[]; onCreated: () => void }) {
  const [name, setName] = useState("");
  const [goal, setGoal] = useState("");
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  const wanted = name.trim().toLowerCase();
  const taken = looms.some((l) => l.name.toLowerCase() === wanted);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (saving || !wanted) return;
    setSaving(true);
    const failed = await createLoom(name, goal);
    setSaving(false);
    setProblem(failed);
    if (!failed) onCreated();
  };
  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <label htmlFor="loom-name" className="head mb-1.5 block text-[12.5px]">Name</label>
        <input id="loom-name" className={field} value={name} maxLength={120} onChange={(e) => setName(e.target.value)} placeholder="Running club" aria-describedby="loom-name-taken" />
        <p id="loom-name-taken" role="status" className="mt-1.5 text-[12.5px] text-gold empty:hidden">{taken ? "You already have a loom with this name. You can still use it." : ""}</p>
      </div>
      <div>
        <label htmlFor="loom-goal" className="head mb-1.5 block text-[12.5px]">Goal <span className="font-normal text-ink-3">(optional)</span></label>
        <input id="loom-goal" className={field} value={goal} onChange={(e) => setGoal(e.target.value)} placeholder="What you want to have at the end" />
      </div>
      {problem ? <p role="alert" className="text-[13px] text-destructive">{FAILED[problem]}</p> : null}
      <div className="flex justify-end"><button type="submit" disabled={saving || !wanted} className="btn btn-gold">{saving ? "Creating" : "Create loom"}</button></div>
    </form>
  );
}

export function NewLoom({ looms, onCreated, label = "New loom" }: { looms: LoomOverview[]; onCreated: () => void; label?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className="btn btn-gold"><Plus className="size-4" />{label}</DialogTrigger>
      <DialogContent className="border-hairline-2 bg-[#0b0d14] sm:max-w-[460px]">
        <DialogTitle className="head text-[18px]">New loom</DialogTitle>
        <DialogDescription className="text-[13px] text-ink-2">One idea or project to collect strands for.</DialogDescription>
        <Form looms={looms} onCreated={() => { setOpen(false); onCreated(); }} />
      </DialogContent>
    </Dialog>
  );
}
