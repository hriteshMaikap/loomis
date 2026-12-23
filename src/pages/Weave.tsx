import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Pin, RefreshCw, RotateCcw, Scissors, X } from "lucide-react";
import { AnimatePresence, LayoutGroup, animate, motion } from "motion/react";
import { CiteContext, Cited, ModalityIcon, StrandId, citesIn, glow } from "@/components/strand";
import { Slider } from "@/components/ui/slider";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { MODALITY, OUTPUT_MODES, STATE_IDS, cognitiveStates } from "@/data/mockData";
import type { OutputMode, Strand } from "@/data/types";
import { cn } from "@/lib/utils";
import { Aperture } from "@/strands/Aperture";
import { Strands, type StrandsHandle } from "@/strands/Strands";
import { flow, type Strand2D } from "@/strands/geometry";
import { useLoom, useSelection } from "@/store/useLoom";

function Ticker({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const from = useRef(value);
  useEffect(() => {
    const c = animate(from.current, value, { duration: 0.5, onUpdate: (v) => { from.current = v; if (ref.current) ref.current.textContent = Math.round(v).toLocaleString(); } });
    return () => c.stop();
  }, [value]);
  return <span ref={ref}>{value.toLocaleString()}</span>;
}

function Intent() {
  const { stateId, setState, mode, setMode, aperture, setAperture, clearOverrides, overrides } = useLoom();
  const { state } = useSelection();
  const admitted = state.borderline.filter((b) => aperture >= b.at).length;
  const touched = Object.keys(overrides[stateId]).length > 0 || aperture !== 35;
  const chip = (on: boolean) => cn("rounded-md border px-2.5 py-1.5 text-[12.5px] font-medium whitespace-nowrap transition-colors", on ? "border-gold/60 bg-gold/10 text-ink" : "border-hairline-2 text-ink-2 hover:text-ink");
  return (
    <div className="flex flex-wrap items-start gap-x-5 gap-y-3 border-b border-hairline bg-[#0b0d14] px-5 py-3">
      <section>
        <h2 className="head mb-1.5 text-[12.5px]">Active state</h2>
        <div role="radiogroup" aria-label="Active state" className="flex gap-1.5">
          {STATE_IDS.map((id) => <button key={id} type="button" role="radio" aria-checked={id === stateId} onClick={() => setState(id)} className={chip(id === stateId)}>{cognitiveStates[id].label}</button>)}
        </div>
      </section>
      <section>
        <h2 className="head mb-1.5 text-[12.5px]">Output</h2>
        <div role="radiogroup" aria-label="Output mode" className="flex gap-1.5">
          {(Object.keys(OUTPUT_MODES) as OutputMode[]).map((m) => <button key={m} type="button" role="radio" aria-checked={m === mode} title={OUTPUT_MODES[m].blurb} onClick={() => setMode(m)} className={chip(m === mode)}>{OUTPUT_MODES[m].label}</button>)}
        </div>
      </section>
      <section className="min-w-[170px] flex-1">
        <div className="flex items-center justify-between gap-3">
          <h2 className="head text-[12.5px]">Aperture</h2>
          {touched ? <button type="button" onClick={clearOverrides} className="flex items-center gap-1.5 text-[12px] font-medium text-gold hover:text-gold-core"><RotateCcw className="size-3" />Reset selection</button> : null}
        </div>
        <Slider aria-label="Context aperture" className="mt-3 mb-1.5" value={[aperture]} onValueChange={([v]) => setAperture(v)} />
        <div className="flex justify-between gap-3 text-[11.5px] text-ink-3"><span>Focused</span><span className="truncate text-ink-2">{admitted ? `${admitted} borderline let in` : "Goal only"}</span><span>Serendipity</span></div>
      </section>
    </div>
  );
}

function Row({ s, lit, hot, onToggle, onHover }: { s: Strand; lit: boolean; hot: boolean; onToggle: () => void; onHover: (id: string | null) => void }) {
  return (
    <motion.li layout="position" layoutId={`w-${s.id}`} data-strand={s.id} data-lit={lit} transition={{ type: "spring", damping: 30, stiffness: 260 }}
      onMouseEnter={() => onHover(s.id)} onMouseLeave={() => onHover(null)}
      className={cn("group relative flex items-center gap-2.5 rounded-r-lg pr-1.5 pl-3.5 transition-[background-color,opacity] duration-300", lit ? "bg-[#0b0d14] py-2" : "py-1 opacity-50 hover:opacity-100", hot && "cite-pulse opacity-100")}>
      <span aria-hidden className={cn("absolute inset-y-1 left-0 w-[2px] rounded-full", lit ? "strand-bar" : "bg-slate-600")} style={glow(s.modality)} />
      <ModalityIcon strand={s} />
      <Tooltip>
        <TooltipTrigger asChild>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13px] font-medium text-ink">{s.short}</span>
            {lit ? <span className="block"><StrandId id={s.id} /> <span className="meta">{s.wovenTokens} tok</span></span> : null}
          </span>
        </TooltipTrigger>
        <TooltipContent side="left" className="max-w-[260px]">{s.claim}</TooltipContent>
      </Tooltip>
      <button type="button" onClick={onToggle} aria-label={`${lit ? "Prune" : "Pin"} ${s.short}`} className="flex items-center gap-1 rounded-md px-2 py-1 text-[12px] text-ink-2 transition-colors hover:bg-white/10 hover:text-ink">
        {lit ? <Scissors className="size-3" /> : <Pin className="size-3" />}{lit ? "Prune" : "Pin"}
      </button>
    </motion.li>
  );
}

const KIND = { SLM: "text-sky-200", GRAPH: "text-violet-200", LLM: "text-gold" } as const;

function AgentStrip({ step }: { step: number }) {
  const { state, activated, pruned, woven } = useSelection();
  const [open, setOpen] = useState(true);
  const detail = (i: number) => (i === 2 ? `Kept ${activated.length}, pruned ${pruned.length}, ${woven.toLocaleString()} tokens left.` : state.trace[i].detail);
  return (
    <section aria-label="Agent trace" className="border-b border-hairline pb-3">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex w-full items-center justify-between py-1 text-[12.5px] text-ink-2 hover:text-ink">
        <span>{step < 4 ? "Weaving" : `Woven in ${(state.trace.reduce((n, t) => n + t.ms, 0) / 1000).toFixed(2)} s by 4 agents`}</span>
        <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} />
      </button>
      <AnimatePresence initial={false}>
        {open ? (
          <motion.ol initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="grid grid-cols-4 overflow-hidden">
            {state.trace.map((t, i) => (
              <Tooltip key={t.agent}>
                <TooltipTrigger asChild>
                  <li className={cn("relative pt-4 pr-2 transition-opacity duration-300", i > step && "opacity-35")}>
                    <span aria-hidden className={cn("absolute top-[7px] right-0 left-0 h-px transition-colors duration-500", i < step ? "bg-gold/70" : "bg-hairline-2")} />
                    <span aria-hidden className={cn("absolute top-1 left-0 size-[7px] rounded-full transition-all", i < step ? "bg-gold" : i === step ? "animate-pulse bg-white" : "bg-slate-600")} />
                    <span className="block truncate text-[12.5px] font-medium text-ink">{t.agent}</span>
                    <span className="meta"><span className={KIND[t.kind]}>{t.kind}</span> {i < step ? `${t.ms.toLocaleString()}ms` : ""}</span>
                  </li>
                </TooltipTrigger>
                <TooltipContent className="max-w-[240px]">{detail(i)}</TooltipContent>
              </Tooltip>
            ))}
          </motion.ol>
        ) : null}
      </AnimatePresence>
    </section>
  );
}

function Projection({ woven: snap, step, onReweave }: { woven: Set<string>; step: number; onReweave: () => void }) {
  const { state, activated, activeIds, byId } = useSelection();
  const { mode, braidId, closeBraid } = useLoom();
  const doc = state.projections[mode];
  const cited = useMemo(() => new Set(doc.sections.flatMap((s) => s.sentences.flatMap(citesIn))), [doc]);
  const sections = doc.sections
    .map((s) => ({ ...s, sentences: s.sentences.filter((t) => { const c = citesIn(t); return !c.length || c.some((id) => snap.has(id)); }) }))
    .filter((s) => s.sentences.some((t) => citesIn(t).length));
  const extra = [...snap].filter((id) => !cited.has(id)).map((id) => byId.get(id)!).filter(Boolean);
  const waiting = activated.filter((s) => !snap.has(s.id));
  const lost = [...snap].filter((id) => !activeIds.has(id));
  const stale = waiting.length + lost.length > 0;
  const braid = state.emergingBraids.find((b) => b.id === braidId);
  let n = 0;
  const line = (t: string) => {
    const c = citesIn(t), unsupported = c.length > 0 && !c.some((id) => activeIds.has(id));
    return (
      <motion.span key={t} initial={{ opacity: 0 }} animate={{ opacity: unsupported ? 0.42 : 1 }} transition={{ delay: Math.min(1.1, n++ * 0.07), duration: 0.4 }}
        title={unsupported ? "Its only source has been pruned" : undefined} className={cn(unsupported && "decoration-slate-500 decoration-dashed underline underline-offset-4")}>
        <Cited text={t} />{" "}
      </motion.span>
    );
  };
  return (
    <div className="pt-5">
      <AnimatePresence>
        {step >= 4 && stale ? (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="mb-5 flex items-center justify-between gap-4 rounded-lg bg-gold/10 py-2 pr-2 pl-4 text-[13px] text-ink">
              <span>{[waiting.length && `${waiting.length} new ${waiting.length > 1 ? "strands" : "strand"} to weave in`, lost.length && `${lost.length} pruned since this draft`].filter(Boolean).join(", ")}</span>
              <button type="button" onClick={onReweave} className="btn btn-gold !h-8 !px-3"><RefreshCw className="size-3.5" />Reweave</button>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
      {step < 4 ? (
        <div className="space-y-3 pt-2" aria-label="Weaving">
          {[62, 96, 90, 74, 0, 40, 94, 88, 58].map((w, i) => w ? <motion.div key={i} className="h-2 rounded bg-slate-600" initial={{ width: 0, opacity: 0 }} animate={{ width: `${w}%`, opacity: [0, 0.9, 0.35] }} transition={{ delay: i * 0.1, duration: 0.9 }} /> : <div key={i} className="h-4" />)}
        </div>
      ) : (
        <article key={`${state.id}-${mode}-${[...snap].join()}`} className="max-w-[64ch] pb-16">
          {braid ? <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/[.07] py-1 pr-1.5 pl-3 text-[12.5px] text-ink">From the braid “{braid.title}”<button type="button" aria-label="Dismiss braid label" onClick={closeBraid} className="rounded-full p-0.5 text-ink-2 hover:bg-white/10 hover:text-ink"><X className="size-3" /></button></p> : null}
          <h1 className="text-[27px] leading-[1.2] font-semibold tracking-[-0.01em] text-ink">{doc.title}</h1>
          <p className="mt-3 text-[16.5px] leading-[1.6] text-ink-2">{doc.thesis}</p>
          {snap.size === 0 ? <p className="mt-6 text-ink-2">Nothing is lit, so there is nothing to cite. Pin a strand and reweave.</p> : null}
          {sections.map((s) => (
            <section key={s.heading} className="mt-7">
              <h2 className="text-[16px] font-semibold text-ink">{s.heading}</h2>
              <p className="mt-1.5 text-[15px] leading-[1.75] text-[#d3d7e4]">{s.sentences.map(line)}</p>
            </section>
          ))}
          {extra.length ? (
            <section className="mt-7">
              <h2 className="text-[16px] font-semibold text-ink">Also woven in</h2>
              <ul className="mt-1.5 space-y-1.5 text-[15px] leading-[1.7] text-[#d3d7e4]">{extra.map((s) => <li key={s.id}>{line(`${s.claim} [${s.id}]`)}</li>)}</ul>
            </section>
          ) : null}
          <section className="mt-9">
            <h2 className="head text-[16px]">Next steps</h2>
            <ol className="mt-3">
              {doc.steps.map((t, i) => (
                <li key={t.text} className="flex items-baseline gap-4 border-t border-hairline py-2.5 text-[14.5px] text-ink"><span className="meta">{i + 1}</span><span className="flex-1">{t.text}</span><span className="text-[12.5px] whitespace-nowrap text-ink-3">{t.size}</span></li>
              ))}
            </ol>
          </section>
        </article>
      )}
    </div>
  );
}

export default function Weave() {
  const { stateId, mode, setOverride, aperture, braidId } = useLoom();
  const { activated, pruned, activeIds, byId, woven, candidate, reduction } = useSelection();
  const [hovered, setHovered] = useState<string | null>(null);
  const [showPruned, setShowPruned] = useState(true);
  const [step, setStep] = useState(0);
  const [snap, setSnap] = useState<Set<string>>(activeIds);
  const root = useRef<HTMLDivElement>(null), list = useRef<HTMLDivElement>(null), ring = useRef<HTMLDivElement>(null), lines = useRef<StrandsHandle>(null);
  const timers = useRef<number[]>([]);
  const live = useRef(activeIds);
  live.current = activeIds;

  const weave = useCallback(() => {
    timers.current.forEach(clearTimeout);
    setSnap(new Set(live.current));
    setStep(0);
    timers.current = [220, 440, 680, 1250].map((ms, i) => window.setTimeout(() => setStep(i + 1), ms));
  }, []);
  // A new state, output or braid is a new question, so it weaves by itself. Edits to the selection wait for Reweave.
  useEffect(() => { weave(); return () => timers.current.forEach(clearTimeout); }, [stateId, mode, braidId === null ? "" : braidId, weave]);

  const lookup = useCallback((id: string) => byId.get(id), [byId]);
  const colorOf = useRef(lookup);
  colorOf.current = lookup;

  /** Filaments start wherever the lit rows currently are on screen. */
  const build = useCallback((): Strand2D[] => {
    const R = root.current?.getBoundingClientRect(), L = list.current?.getBoundingClientRect(), A = ring.current?.getBoundingClientRect();
    if (!R || !L || !A) return [];
    const cx = A.left + A.width / 2 - R.left, cy = A.top + A.height / 2 - R.top;
    const out: Strand2D[] = [];
    list.current!.querySelectorAll<HTMLElement>('[data-lit="true"]').forEach((el) => {
      const r = el.getBoundingClientRect(), y = r.top + r.height / 2;
      const s = colorOf.current(el.dataset.strand!);
      if (!s || y < L.top || y > L.bottom) return;
      out.push({ id: s.id, color: MODALITY[s.modality].color, points: flow({ x: r.right - R.left + 4, y: y - R.top }, { x: cx, y: cy }) });
    });
    const end = cx + A.width / 2 + 26;
    out.push({ id: "out", color: "#F5C451", solid: true, width: 1.5, points: [{ x: cx, y: cy }, { x: (cx + end) / 2, y: cy }, { x: end, y: cy }] });
    return out;
  }, []);
  // Rows spring into place after a change, so follow them until they settle.
  const signature = activated.map((s) => s.id).join();
  useLayoutEffect(() => {
    let raf = 0; const t0 = performance.now();
    const tick = () => { lines.current?.rebuild(); if (performance.now() - t0 < 900) raf = requestAnimationFrame(tick); };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [signature, showPruned]);

  const levels = useMemo(() => {
    const l: Record<string, number> = { out: activated.length ? 1 : 0 };
    activated.forEach((s) => { l[s.id] = !hovered ? 1 : hovered === s.id ? 1.5 : 0.25; });
    return l;
  }, [activated, hovered]);

  const reveal = (id: string) => {
    if (!activeIds.has(id)) setShowPruned(true);
    const el = list.current?.querySelector(`[data-strand="${id}"]`);
    el?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  };
  const citeHover = useCallback((id: string | null) => { setHovered(id); if (id) list.current?.querySelector(`[data-strand="${id}"]`)?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, []);

  return (
    <CiteContext value={{ hovered, setHovered: citeHover, onPick: reveal, active: activeIds, lookup }}>
      <div className="flex h-full flex-col">
        <Intent />
        <div ref={root} className="relative grid min-h-0 flex-1 grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <section aria-label="Context selector" className="flex min-h-0 min-w-0 flex-col pt-6 pl-5">
          <p className="meta !text-ink">{activated.length} activated, {pruned.length} pruned, {reduction}% reduction</p>
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="mt-2 pr-4">
                <div className="flex items-baseline gap-2"><span className="text-[27px] leading-none font-semibold text-gold"><Ticker value={woven} /></span><span className="text-[12.5px] text-ink-2">of {candidate.toLocaleString()} candidate tokens</span></div>
                <div className="mt-2.5 h-[3px] rounded-full bg-white/10"><motion.div className="h-full rounded-full bg-gold" animate={{ width: `${(woven / candidate) * 100}%` }} /></div>
              </div>
            </TooltipTrigger>
            <TooltipContent className="max-w-[260px]">Candidate tokens are the passages plain similarity search would have sent.</TooltipContent>
          </Tooltip>
          <LayoutGroup>
            <motion.div layoutScroll ref={list} onScroll={() => lines.current?.rebuild()} className="mt-4 min-h-0 flex-1 overflow-x-hidden overflow-y-auto pb-6 [scrollbar-width:none]">
              <h2 className="sr-only">Activated strands</h2>
              <ul className="space-y-1.5 pl-1">{activated.map((s) => <Row key={s.id} s={s} lit hot={hovered === s.id} onHover={setHovered} onToggle={() => setOverride(s.id, "prune")} />)}</ul>
              {!activated.length ? <p className="py-4 pr-4 text-[13px] text-ink-2">Everything is pruned. Pin a strand to give the loom something to weave.</p> : null}
              <button type="button" aria-expanded={showPruned} onClick={() => setShowPruned(!showPruned)} className="mt-5 mb-1.5 flex items-center gap-2 pl-1 text-[12.5px] font-medium text-ink-2 hover:text-ink">
                <ChevronDown className={cn("size-3.5 transition-transform", !showPruned && "-rotate-90")} />Pruned strands ({pruned.length})
              </button>
              {showPruned ? <ul className="space-y-0.5 pl-1">{pruned.map((s) => <Row key={s.id} s={s} lit={false} hot={hovered === s.id} onHover={setHovered} onToggle={() => setOverride(s.id, "pin")} />)}</ul> : null}
            </motion.div>
          </LayoutGroup>
        </section>
        <section aria-label="Projection" className="relative flex min-h-0 min-w-0 pl-[132px]">
          <div ref={ring} className="absolute top-[38%] left-[14px] z-10 w-[92px] -translate-y-1/2"><Aperture open={0.12 + (aperture / 100) * 0.88} /></div>
          <div className="relative min-w-0 flex-1 bg-[#0b0d14]">
            <span aria-hidden className="absolute inset-y-0 left-0 w-px" style={{ background: "#F5C451", opacity: 0.55 }} />
            <div className="h-full overflow-y-auto px-8 pt-4">
              <h2 className="head mb-2 text-[15px]">Synthesis Studio</h2>
              <AgentStrip step={step} />
              <Projection woven={snap} step={step} onReweave={weave} />
            </div>
          </div>
        </section>
        <Strands ref={lines} build={build} levels={levels} className="z-[5]" />
        </div>
      </div>
    </CiteContext>
  );
}
