/** Taking a loom off the home page, and bringing it back. Nothing is deleted either way. */
import { useState } from "react";
import { Archive, ArchiveRestore } from "lucide-react";
import { Link } from "react-router";
import { toast } from "sonner";
import { SaveFailed } from "@/components/LoomForm";
import { archiveLoom, restoreLoom, type LoomDetails, type LoomOverview, type Problem } from "@/lib/looms";
import { useLoom } from "@/store/useLoom";

type Named = Pick<LoomDetails, "id" | "name">;

function useFiling(loom: Named, archived: boolean, onDone: (loom: LoomDetails) => void) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  const file = async () => {
    if (busy) return;
    setBusy(true);
    const reply = await (archived ? archiveLoom : restoreLoom)(loom.id);
    setBusy(false);
    setProblem(reply.ok ? null : reply.problem);
    if (reply.ok) onDone(reply.data);
  };
  return { file, busy, problem };
}

export function ArchiveLoom({ loom, onArchived }: { loom: Named; onArchived: (loom: LoomDetails) => void }) {
  const { file, busy, problem } = useFiling(loom, true, (filed) => {
    toast(`${loom.name} is archived`, { description: "Its strands are kept. You can bring it back from the bottom of the home page." });
    onArchived(filed);
  });
  return (
    <>
      <button type="button" onClick={file} disabled={busy} className="btn btn-ghost !h-8 !px-3 !text-[13px]"><Archive className="size-3.5" />{busy ? "Archiving" : "Archive"}</button>
      {problem ? <div className="w-0 min-w-full text-right"><SaveFailed problem={problem} /></div> : null}
    </>
  );
}

export function RestoreLoom({ loom, onRestored }: { loom: Named; onRestored: (loom: LoomDetails) => void }) {
  const setArchived = useLoom((s) => s.setArchived);
  const { file, busy, problem } = useFiling(loom, false, (restored) => {
    // From the home page, nothing else tells the switcher that this loom is back.
    setArchived(loom.id, false);
    onRestored(restored);
  });
  return (
    <div className="flex items-center gap-4">
      <SaveFailed problem={problem} />
      <button type="button" aria-label={`Bring back ${loom.name}`} onClick={file} disabled={busy} className="btn btn-ghost !h-8 shrink-0 !px-3 !text-[13px]"><ArchiveRestore className="size-3.5" />{busy ? "Bringing back" : "Bring back"}</button>
    </div>
  );
}

/** Closed by default: archived looms are out of the way, not lost. */
export function ArchivedLooms({ looms, onRestored }: { looms: LoomOverview[]; onRestored: () => void }) {
  if (!looms.length) return null;
  return (
    <details className="mt-14 max-w-[760px]">
      <summary className="w-fit cursor-pointer text-[14px] text-ink-2 transition-colors hover:text-ink">Archived looms ({looms.length})</summary>
      <ul className="mt-3">
        {looms.map((loom) => (
          <li key={loom.id} className="flex items-center justify-between gap-6 border-t border-hairline py-3">
            <div className="min-w-0">
              <Link to={`/loom/${loom.id}`} className="block truncate text-[14.5px] text-ink hover:underline">{loom.name}</Link>
              <p className="mt-0.5 text-[12.5px] text-ink-3">{loom.strand_count} {loom.strand_count === 1 ? "strand" : "strands"}</p>
            </div>
            <RestoreLoom loom={loom} onRestored={onRestored} />
          </li>
        ))}
      </ul>
    </details>
  );
}
