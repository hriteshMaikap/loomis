import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Play } from "lucide-react";
import { concepts } from "@/data/mockData";
import { cn } from "@/lib/utils";
import { useSelection } from "@/store/useLoom";
import { ModalityIcon } from "./strand";

/** Tour order: a capture lands in the episodic log, settles into the graph, then returns when a goal calls it. */
const TOUR = [
  { col: 1, text: "Captured. It lands in the log untouched, with the state that was active." },
  { col: 2, text: "Consolidated. Repeated use promotes its claim onto a concept in the graph." },
  { col: 0, text: "Recalled. The goal needs it, so it returns to working state." },
];

export function MemoryTiers() {
  const { state, all, activated, activeIds } = useSelection();
  const [tour, setTour] = useState(-1);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const play = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [0, 1, 2, 3].map((i) => window.setTimeout(() => setTour(i === 3 ? -1 : i), i * 2300));
  };
  const hero = activated[0];
  const col = tour >= 0 ? TOUR[tour].col : -1;
  const log = useMemo(() => [...all].sort((a, b) => a.ageDays - b.ageDays), [all]);

  const Column = ({ i, title, blurb, children }: { i: number; title: string; blurb: string; children: ReactNode }) => (
    <section className={cn("flex min-h-0 min-w-0 flex-col border-t-2 pt-4 transition duration-500", col === i ? "border-gold" : "border-hairline-2", col >= 0 && col !== i && "opacity-45")}>
      <h2 className="head text-[14px]">{title}</h2>
      <p className={cn("mt-1.5 min-h-[44px] text-[13.5px]", col === i ? "text-gold-core" : "text-ink-2")}>{col === i ? TOUR[tour].text : blurb}</p>
      <div className="mt-3 min-h-0 flex-1 overflow-y-auto rounded-lg bg-[#0b0d14] px-5 py-4">{children}</div>
    </section>
  );
  const mark = (id: string, i: number) => cn("rounded-md transition-all duration-500", col === i && hero?.id === id && "bg-gold/15 shadow-[0_0_0_5px_rgba(245,196,81,.15)]");

  return (
    <div className="flex h-full flex-col px-8 pt-20 pb-6">
      <div className="flex justify-end"><button type="button" onClick={play} disabled={!hero || tour >= 0} className="btn btn-ghost"><Play className="size-3.5" />{hero ? `Follow “${hero.short}”` : "Nothing to follow"}</button></div>
      <div className="mt-6 grid min-h-0 flex-1 grid-cols-3 gap-6">
        {Column({ i: 0, title: "Working state", blurb: "What you are doing right now. Small on purpose.", children: (
          <>
            <p className="text-[16px] leading-snug font-semibold text-gold-core">{state.goal}</p>
            <ul className="mt-2 text-[13px] text-ink-2">{state.constraints.map((c) => <li key={c}>{c}</li>)}</ul>
            <ul className="mt-5 space-y-2.5">{activated.map((s) => <li key={s.id} className={cn("flex items-center gap-2.5 text-[13.5px]", mark(s.id, 0))}><ModalityIcon strand={s} /><span className="truncate">{s.short}</span><span className="meta ml-auto">{s.wovenTokens} tok</span></li>)}</ul>
          </>
        ) })}
        {Column({ i: 1, title: "Episodic memory", blurb: "Everything as it arrived, in order. It fades unless used.", children: (
          <ol className="space-y-3">{log.map((s) => (
            <li key={s.id} className={cn("grid grid-cols-[92px_1fr] items-baseline gap-3 text-[13.5px]", mark(s.id, 1))}>
              <span className="meta">{s.timestamp}</span>
              <span className="min-w-0" style={{ opacity: 0.45 + s.strength / 180 }}><span className="flex items-center gap-2"><ModalityIcon strand={s} /><span className="truncate">{s.short}</span><span className="meta ml-auto">{s.strength}%</span></span></span>
            </li>
          ))}</ol>
        ) })}
        {Column({ i: 2, title: "Semantic graph", blurb: "What stayed true across sources, held as concepts and typed edges.", children: (
          <ul className="space-y-4">{concepts.map((c) => {
            const mine = all.filter((s) => s.concept === c.id);
            return (
              <li key={c.id}>
                <p className="flex items-center justify-between text-[14px] font-semibold">{c.label}<span className="meta font-normal">{mine.length} {mine.length === 1 ? "strand" : "strands"}</span></p>
                <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1">{mine.map((s) => <span key={s.id} className={cn("flex items-center gap-1.5 text-[12.5px]", activeIds.has(s.id) ? "text-ink" : "text-ink-3", mark(s.id, 2))}><ModalityIcon strand={s} className="size-3" />{s.short}</span>)}</div>
              </li>
            );
          })}</ul>
        ) })}
      </div>
    </div>
  );
}
