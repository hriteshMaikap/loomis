/** What the "New loom" and "Edit loom" forms share. */
import { useId } from "react";
import type { LoomOverview, Problem } from "@/lib/looms";

const box = "w-full rounded-md border border-hairline-2 bg-black/30 px-3 py-2 text-[14px] text-ink outline-none placeholder:text-ink-3 focus:border-gold/60";
const FAILED: Record<Problem, string> = {
  backend: "The loomis backend isn't running, so this wasn't saved. Start it, then try again.",
  database: "The database isn't answering, so this wasn't saved. Start PostgreSQL, then try again.",
  missing: "This loom no longer exists, so this wasn't saved.",
  unknown: "This couldn't be saved. The reason is in the terminal where loomis is running.",
};

interface FieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  optional?: boolean;
  lines?: boolean;
  maxLength?: number;
  note?: string;
}

export function Field({ label, value, onChange, placeholder, optional, lines, maxLength, note }: FieldProps) {
  const id = useId();
  const shared = { id, value, placeholder, maxLength, "aria-describedby": note === undefined ? undefined : `${id}-note` };
  return (
    <div>
      <label htmlFor={id} className="head mb-1.5 block text-[12.5px]">{label}{optional ? <span className="font-normal text-ink-3"> (optional)</span> : null}</label>
      {lines
        ? <textarea {...shared} className={`${box} h-20 resize-none`} onChange={(e) => onChange(e.target.value)} />
        : <input {...shared} className={box} onChange={(e) => onChange(e.target.value)} />}
      {note === undefined ? null : <p id={`${id}-note`} role="status" className="mt-1.5 text-[12.5px] text-gold empty:hidden">{note}</p>}
    </div>
  );
}

/** A name may be used twice, so this only warns. */
export function NameField({ value, onChange, others }: { value: string; onChange: (value: string) => void; others: LoomOverview[] }) {
  const wanted = value.trim().toLowerCase();
  const taken = others.some((l) => l.name.toLowerCase() === wanted);
  return <Field label="Name" value={value} onChange={onChange} maxLength={120} placeholder="Running club" note={taken ? "You already have a loom with this name. You can still use it." : ""} />;
}

export function SaveFailed({ problem }: { problem: Problem | null }) {
  return problem ? <p role="alert" className="text-[13px] text-destructive">{FAILED[problem]}</p> : null;
}
