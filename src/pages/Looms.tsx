import { useRef, useState } from "react";
import { ArchivedLooms } from "@/components/ArchiveLoom";
import { LoomCard } from "@/components/LoomCard";
import { NewLoom } from "@/components/NewLoom";
import { AllArchived, LoomsLoading, LoomsUnavailable, NoLooms } from "@/components/LoomStates";
import { MODALITIES, MODALITY } from "@/data/mockData";
import { useLooms, type LoomOverview } from "@/lib/looms";
import { LoomThreads } from "@/strands/LoomThreads";

const NONE: LoomOverview[] = [];

export default function Looms() {
  const { result, retry, retrying } = useLooms();
  const archive = useLooms("archived");
  const page = useRef<HTMLDivElement>(null);
  const [lit, setLit] = useState<number | null>(null);
  const archived = archive.result.status === "ready" ? archive.result.looms : NONE;
  const looms = result.status === "ready" ? result.looms : NONE;
  return (
    <div className="relative h-full">
      {result.status === "loading" ? null : <LoomThreads looms={looms} page={page} lit={lit} />}
      <div className="absolute inset-0 overflow-y-auto">
        <div ref={page} className="relative min-h-full px-8 pt-10 pb-12">
          <div className="flex items-end gap-7">
            <h1 className="head text-[56px] leading-none !tracking-[-0.045em]">Your looms</h1>
            {looms.length ? <NewLoom looms={looms} onCreated={retry} /> : null}
          </div>
          {looms.length ? (
            <>
              <ul aria-label="Thread colours" className="mt-5 flex gap-5 text-[13px] text-ink-2">
                {MODALITIES.map((kind) => <li key={kind} className="flex items-center gap-2"><span className="h-[3px] w-4 rounded-full" style={{ background: MODALITY[kind].color }} />{MODALITY[kind].label}</li>)}
              </ul>
              <ul className="mt-[170px] grid grid-cols-3 gap-x-5 gap-y-[160px] min-[1800px]:grid-cols-4">
                {looms.map((loom) => <li key={loom.id} data-loom={loom.id}><LoomCard loom={loom} onLight={(on) => setLit(on ? loom.id : null)} /></li>)}
              </ul>
            </>
          ) : null}
          {result.status === "loading" ? <LoomsLoading /> : null}
          {result.status === "failed" ? <LoomsUnavailable problem={result.problem} onRetry={retry} retrying={retrying} /> : null}
          {result.status === "ready" && archive.result.status !== "loading" && !looms.length ? (archived.length ? <AllArchived onCreated={retry} /> : <NoLooms onCreated={retry} />) : null}
          {result.status === "ready" ? <ArchivedLooms looms={archived} onRestored={() => { retry(); archive.retry(); }} /> : null}
          {result.status === "ready" && archive.result.status === "failed" ? <p className="mt-14 text-[13px] text-ink-3">Archived looms couldn't be loaded. Refresh the page to try again.</p> : null}
        </div>
      </div>
    </div>
  );
}
