import { useState, type FormEvent } from "react";
import { Plus } from "lucide-react";
import { Field, NameField, SaveFailed } from "@/components/LoomForm";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { createLoom, type LoomOverview, type Problem } from "@/lib/looms";

function Form({ looms, onCreated }: { looms: LoomOverview[]; onCreated: () => void }) {
  const [name, setName] = useState("");
  const [goal, setGoal] = useState("");
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState<Problem | null>(null);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (saving || !name.trim()) return;
    setSaving(true);
    const reply = await createLoom(name, goal);
    setSaving(false);
    if (reply.ok) onCreated();
    else setFailed(reply.problem);
  };
  return (
    <form onSubmit={submit} className="space-y-4">
      <NameField value={name} onChange={setName} others={looms} />
      <Field label="Goal" optional value={goal} onChange={setGoal} placeholder="What you want to have at the end" />
      <SaveFailed problem={failed} />
      <div className="flex justify-end"><button type="submit" disabled={saving || !name.trim()} className="btn btn-gold">{saving ? "Creating" : "Create loom"}</button></div>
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
