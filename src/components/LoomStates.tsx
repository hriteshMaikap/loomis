import type { ReactNode } from "react";
import { NewLoom } from "@/components/NewLoom";
import type { Problem } from "@/lib/looms";

/** Outlines of the cards. They wait a moment, so a quick load doesn't flash. */
export function LoomsLoading() {
  return (
    <div role="status" className="mt-[190px] grid animate-in grid-cols-3 gap-5 fade-in fill-mode-both delay-300 min-[1800px]:grid-cols-4">
      <span className="sr-only">Loading your looms</span>
      {[0, 1, 2].map((i) => (
        <div key={i} aria-hidden className="panel h-[300px] px-5 pt-5">
          <div className="mt-[160px] h-4 w-2/5 rounded bg-white/[.07]" />
          <div className="mt-3 h-3 w-4/5 rounded bg-white/[.05]" />
        </div>
      ))}
    </div>
  );
}

function Command({ children }: { children: string }) {
  return <code className="mt-3 block w-fit max-w-full rounded-md border border-hairline bg-[#0b0d14] px-3 py-2 font-mono text-[13px] break-words text-ink select-all">{children}</code>;
}

export function AllArchived({ onCreated }: { onCreated: () => void }) {
  return (
    <section className="mt-10 max-w-[60ch]">
      <h2 className="head text-[18px]">All your looms are archived</h2>
      <p className="mt-2 text-ink-2">Bring one back from the list below, or start a new one.</p>
      <div className="mt-5"><NewLoom looms={[]} onCreated={onCreated} /></div>
    </section>
  );
}

export function NoLooms({ onCreated }: { onCreated: () => void }) {
  return (
    <section className="mt-10 max-w-[60ch]">
      <h2 className="head text-[18px]">You have no looms yet</h2>
      <p className="mt-2 text-ink-2">A loom holds everything you collect for one idea or project: links, notes, papers and memos.</p>
      <div className="mt-5"><NewLoom looms={[]} onCreated={onCreated} label="Create your first loom" /></div>
      <p className="mt-9 text-[13px] text-ink-3">Or look around with sample looms first. Run this in the project folder, then refresh the page.</p>
      <Command>uv run --directory backend loomis load-samples</Command>
    </section>
  );
}

const PROBLEMS: Record<Problem, { title: string; help: ReactNode }> = {
  backend: {
    title: "The loomis backend isn't running",
    help: <><p className="mt-2 text-ink-2">Your looms are kept there, so they can't be shown. Start loomis from the project folder in PowerShell, then try again.</p><Command>{'& "C:\\Program Files\\Git\\bin\\bash.exe" run.sh'}</Command></>,
  },
  database: {
    title: "The database isn't answering",
    help: <p className="mt-2 text-ink-2">loomis is running, but it can't reach PostgreSQL. Open Services in Windows, start postgresql-x64-16, then try again.</p>,
  },
  missing: {
    title: "This loom no longer exists",
    help: null,
  },
  unknown: {
    title: "Your looms couldn't be loaded",
    help: <p className="mt-2 text-ink-2">Something went wrong in the backend. The reason is in the terminal where loomis is running.</p>,
  },
};

export function LoomsUnavailable({ problem, onRetry, retrying }: { problem: Problem; onRetry: () => void; retrying: boolean }) {
  const { title, help } = PROBLEMS[problem];
  return (
    <section role="alert" className="mt-10 max-w-[60ch]">
      <h2 className="head text-[18px]">{title}</h2>
      {help}
      <button type="button" onClick={onRetry} disabled={retrying} className="btn btn-gold mt-5">{retrying ? "Trying" : "Try again"}</button>
    </section>
  );
}
