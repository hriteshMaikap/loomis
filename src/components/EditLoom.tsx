import { useState, type FormEvent } from "react";
import { Pencil } from "lucide-react";
import { Field, NameField, SaveFailed } from "@/components/LoomForm";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { editLoom, type LoomDetails, type LoomEdit, type LoomOverview, type Problem } from "@/lib/looms";

interface Props { loom: LoomDetails; others: LoomOverview[]; onSaved: (loom: LoomDetails) => void }

/** Only what really changed, so saving without a change doesn't count as activity. */
function changes(from: LoomDetails, to: LoomEdit): LoomEdit {
  return Object.fromEntries(Object.entries(to).filter(([key, value]) => JSON.stringify(value) !== JSON.stringify(from[key as keyof LoomEdit])));
}

function Form({ loom, others, onSaved }: Props) {
  const [name, setName] = useState(loom.name);
  const [goal, setGoal] = useState(loom.goal);
  const [problem, setProblem] = useState(loom.problem);
  const [limits, setLimits] = useState(loom.limits.join("\n"));
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState<Problem | null>(null);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (saving || !name.trim()) return;
    setSaving(true);
    const reply = await editLoom(loom.id, changes(loom, {
      name: name.trim(), goal: goal.trim(), problem: problem.trim(), limits: limits.split("\n").map((l) => l.trim()).filter(Boolean),
    }));
    setSaving(false);
    if (reply.ok) onSaved(reply.data);
    else setFailed(reply.problem);
  };
  return (
    <form onSubmit={submit} className="space-y-4">
      {/* Keeping a shared name needs no warning, only choosing one. */}
      <NameField value={name} onChange={setName} others={name.trim() === loom.name ? [] : others} />
      <Field label="Goal" optional value={goal} onChange={setGoal} placeholder="What you want to have at the end" />
      <Field label="Current problem" optional value={problem} onChange={setProblem} placeholder="What is in the way right now" />
      <Field label="Limits, one per line" optional lines value={limits} onChange={setLimits} />
      <SaveFailed problem={failed} />
      <div className="flex justify-end"><button type="submit" disabled={saving || !name.trim()} className="btn btn-gold">{saving ? "Saving" : "Save changes"}</button></div>
    </form>
  );
}

export function EditLoom({ loom, others, onSaved }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className="btn btn-ghost !h-8 !px-3 !text-[13px]"><Pencil className="size-3.5" />Edit loom</DialogTrigger>
      <DialogContent className="border-hairline-2 bg-[#0b0d14] sm:max-w-[520px]">
        <DialogTitle className="head text-[18px]">Edit loom</DialogTitle>
        <DialogDescription className="text-[13px] text-ink-2">These decide what gets picked from your memory. Change them whenever they stop being true.</DialogDescription>
        <Form loom={loom} others={others} onSaved={(saved) => { setOpen(false); onSaved(saved); }} />
      </DialogContent>
    </Dialog>
  );
}
