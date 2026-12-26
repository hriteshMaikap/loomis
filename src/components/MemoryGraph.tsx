import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useNavigate, useSearchParams } from "react-router";
import { MODALITIES, MODALITY, concepts } from "@/data/mockData";
import type { Modality, Strand } from "@/data/types";
import { useSize } from "@/lib/hooks";
import { cn } from "@/lib/utils";
import { Strands } from "@/strands/Strands";
import { rise, sample, toSvgPath, type Pt, type Strand2D } from "@/strands/geometry";
import { useLoom, useSelection } from "@/store/useLoom";
import { ModalityIcon, glow } from "./strand";

type Strength = "all" | "strong" | "fading";
const STRENGTH: Record<Strength, { label: string; test: (n: number) => boolean }> = {
  all: { label: "All", test: () => true },
  strong: { label: "Strong", test: (n) => n >= 70 },
  fading: { label: "Fading", test: (n) => n < 40 },
};
const TOP = 96;

/** Concepts sit on the spine; each strand branches from its concept, alternating above and below. */
function layout(strands: Strand[], w: number, h: number) {
  const mid = TOP + (h - TOP) * 0.5, reach = (h - TOP) * 0.5;
  const spineY = (x: number) => mid + Math.sin((x / w) * 5.2 + 0.6) * reach * 0.1;
  const cx = (i: number) => w * (0.075 + (0.85 * i) / (concepts.length - 1));
  const nodes = new Map<string, Pt>();
  concepts.forEach((c, i) => {
    nodes.set(c.id, { x: cx(i), y: spineY(cx(i)) });
    const mine = strands.filter((s) => s.concept === c.id);
    mine.forEach((s, k) => {
      const up = (k + i) % 2 === 0 ? -1 : 1;
      const tier = Math.floor(k / 2);
      const near = (i + (up > 0 ? 1 : 0)) % 4 < 2;
      const dist = reach * (tier === 0 ? (near ? 0.82 : 0.52) : 0.3 - (tier - 1) * 0.08);
      const x = Math.max(84, Math.min(w - 84, cx(i) + (tier ? 62 * (k % 2 ? 1 : -1) : up * 20 + (near ? 14 : -10))));
      nodes.set(s.id, { x, y: spineY(cx(i)) + up * dist });
    });
  });
  return { nodes, spineY };
}
const arc = (a: Pt, b: Pt, k: number): Pt[] => {
  const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1;
  const bend = Math.min(70, l * 0.2) * (k % 2 ? 1 : -1);
  return [a, { x: mx - (dy / l) * bend, y: my + (dx / l) * bend }, b];
};
const Pill = ({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) => (
  <button type="button" aria-pressed={on} onClick={onClick} className={cn("flex items-center gap-1.5 rounded-full border bg-[#0b0d14] px-3 py-1.5 text-[12.5px] transition-colors", on ? "border-white/40 text-ink" : "border-hairline text-ink-3 hover:text-ink")}>{children}</button>
);

export function MemoryGraph() {
  const { all, edges, byId, activeIds, state } = useSelection();
  const { addToContext, removeFromContext } = useLoom();
  const [params, setParams] = useSearchParams();
  const nav = useNavigate();
  const [ref, { w, h }] = useSize<HTMLDivElement>();
  const [hidden, setHidden] = useState<Set<Modality>>(new Set());
  const [strength, setStrength] = useState<Strength>("all");
  const [hover, setHover] = useState<string | null>(null);
  const [hotEdge, setHotEdge] = useState<number | null>(null);
  const sel = params.get("strand");
  const select = useCallback((id: string | null) => setParams(id ? { strand: id } : {}, { replace: true }), [setParams]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape" && !useLoom.getState().paletteOpen) select(null); };
    addEventListener("keydown", k);
    return () => removeEventListener("keydown", k);
  }, [select]);

  // Geometry only changes when strands do, not on every strength or state change.
  const ids = all.map((s) => s.id).join();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const stable = useMemo(() => all, [ids]);
  const pos = useMemo(() => (w && h ? layout(stable, w, h) : null), [stable, w, h]);

  const build = useCallback((W: number, H: number): Strand2D[] => {
    const { nodes, spineY } = layout(stable, W, H);
    return [
      { id: "spine", color: "#B9C2D6", solid: true, width: 1.75, points: Array.from({ length: 15 }, (_, i) => { const x = -30 + ((W + 60) * i) / 14; return { x, y: spineY(x) }; }) },
      ...stable.map((s): Strand2D => {
        return { id: s.id, color: MODALITY[s.modality].color, points: rise(nodes.get(s.concept)!, nodes.get(s.id)!) };
      }),
      ...edges.map((e, i): Strand2D => ({ id: `e${i}`, color: "#8A93AB", solid: true, width: 1, points: arc(nodes.get(e.from)!, nodes.get(e.to)!, i) })),
    ];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stable, edges]);

  const visible = useCallback((s: Strand) => !hidden.has(s.modality) && STRENGTH[strength].test(s.strength), [hidden, strength]);
  const focus = hover ?? sel;
  const near = useMemo(() => {
    if (!focus) return null;
    const set = new Set([focus]);
    edges.forEach((e) => { if (e.from === focus) set.add(e.to); if (e.to === focus) set.add(e.from); });
    all.forEach((s) => { if (s.concept === focus) set.add(s.id); if (s.id === focus) set.add(s.concept); });
    return set;
  }, [focus, edges, all]);
  const strandLevel = useCallback((s: Strand) => (!visible(s) ? 0.04 : near ? (near.has(s.id) ? 1.3 : 0.15) : activeIds.has(s.id) ? 1 : 0.35), [visible, near, activeIds]);
  const levels = useMemo(() => {
    const l: Record<string, number> = { spine: near ? 0.45 : 1 };
    all.forEach((s) => { l[s.id] = strandLevel(s); });
    edges.forEach((e, i) => {
      const ok = visible(byId.get(e.from)!) && visible(byId.get(e.to)!);
      const touches = focus === e.from || focus === e.to;
      l[`e${i}`] = !ok ? 0 : hotEdge === i ? 2.6 : near ? (touches ? 1.1 : 0.04) : activeIds.has(e.from) && activeIds.has(e.to) ? 0.5 : 0.16;
    });
    return l;
  }, [near, focus, all, edges, visible, strandLevel, hotEdge, activeIds, byId]);

  const strand = sel ? byId.get(sel) : undefined;
  const concept = sel ? concepts.find((c) => c.id === sel) : undefined;
  const linked = sel ? edges.filter((e) => e.from === sel || e.to === sel) : [];
  const edgeMid = hotEdge !== null && pos ? sample(arc(pos.nodes.get(edges[hotEdge].from)!, pos.nodes.get(edges[hotEdge].to)!, hotEdge), 20)[10] : null;

  // Pan like a camera when the drawer would cover the selected node.
  const pan = sel && pos ? Math.max(-370, Math.min(0, w - 370 - 120 - (pos.nodes.get(sel)?.x ?? 0))) : 0;

  return (
    <div className="relative h-full overflow-hidden">
      <div ref={ref} className="absolute inset-0 transition-transform duration-500 ease-[cubic-bezier(.2,.8,.2,1)]" style={{ transform: `translateX(${pan}px)` }}>
        <Strands build={build} levels={levels} />
        {pos ? (
          <>
            <svg className="absolute inset-0 h-full w-full" onClick={() => select(null)} aria-hidden>
              {edges.map((e, i) => (
                <path key={i} d={toSvgPath(arc(pos.nodes.get(e.from)!, pos.nodes.get(e.to)!, i), 20)} fill="none" stroke="transparent" strokeWidth={12} style={{ pointerEvents: (levels[`e${i}`] ?? 0) > 0.1 ? "stroke" : "none" }}
                  onMouseEnter={() => setHotEdge(i)} onMouseLeave={() => setHotEdge(null)} />
              ))}
            </svg>
            {concepts.map((c) => {
              const p = pos.nodes.get(c.id)!;
              return (
                <button key={c.id} type="button" onClick={() => select(c.id)} onMouseEnter={() => setHover(c.id)} onMouseLeave={() => setHover(null)}
                  className={cn("absolute z-10 -translate-x-1/2 -translate-y-1/2 rounded-full border bg-[#0b0d14] px-3 py-1 text-[12.5px] font-semibold whitespace-nowrap transition-all duration-300", sel === c.id ? "border-white text-white" : "border-white/25 text-ink hover:border-white/70", near && !near.has(c.id) && "opacity-40")}
                  style={{ left: p.x, top: p.y }}>{c.label}</button>
              );
            })}
            {all.map((s) => {
              const p = pos.nodes.get(s.id)!, up = p.y < pos.nodes.get(s.concept)!.y, lv = strandLevel(s), size = 6 + s.strength / 14;
              return (
                <button key={s.id} type="button" disabled={!visible(s)} aria-label={`${s.id} ${s.title}`} onClick={() => select(s.id)} onMouseEnter={() => setHover(s.id)} onMouseLeave={() => setHover(null)}
                  className="group absolute z-10 grid size-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full transition-opacity duration-300" style={{ left: p.x, top: p.y, opacity: lv < 0.1 ? 0.12 : lv < 0.2 ? 0.3 : lv < 0.5 ? 0.72 : 1 }}>
                  <span className={cn("strand-bar rounded-full transition-transform duration-300 group-hover:scale-125", sel === s.id && "ring-2 ring-white ring-offset-4 ring-offset-[#07080c]")} style={{ ...glow(s.modality), width: size, height: size }} />
                  <span className={cn("absolute flex items-center gap-1.5 rounded-md bg-[#0b0d14] px-1.5 py-0.5 text-[12px] whitespace-nowrap text-ink", up ? "bottom-9" : "top-9")}><ModalityIcon strand={s} className="size-3" />{s.short}</span>
                </button>
              );
            })}
            {edgeMid ? <span className="meta pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-1/2 rounded-md bg-[#0b0d14] px-2 py-1 !text-ink" style={{ left: edgeMid.x, top: edgeMid.y }}>{edges[hotEdge!].from} {edges[hotEdge!].type} {edges[hotEdge!].to}</span> : null}
          </>
        ) : null}
      </div>

      <div className="absolute top-5 right-8 z-20 flex flex-wrap justify-end gap-1.5">
        {MODALITIES.map((m) => (
          <Pill key={m} on={!hidden.has(m)} onClick={() => setHidden((o) => { const n = new Set(o); if (n.has(m)) n.delete(m); else n.add(m); return n; })}>
            <span className="size-2 rounded-full" style={{ background: hidden.has(m) ? "#475069" : MODALITY[m].color }} />{MODALITY[m].plural}
          </Pill>
        ))}
        <span className="mx-1 w-px bg-hairline-2" />
        {(Object.keys(STRENGTH) as Strength[]).map((k) => <Pill key={k} on={strength === k} onClick={() => setStrength(k)}>{STRENGTH[k].label}</Pill>)}
      </div>
      <p className="pointer-events-none absolute bottom-5 left-8 z-10 max-w-[270px] text-[12.5px] text-ink-2">Brighter branches are lit by {state.label}. Larger points are stronger memories.</p>

      <AnimatePresence>
        {strand || concept ? (
          <motion.aside key="drawer" aria-label="Inspector" initial={{ x: "105%" }} animate={{ x: 0 }} exit={{ x: "105%" }} transition={{ type: "spring", damping: 32, stiffness: 280 }}
            className="absolute inset-y-0 right-0 z-30 flex w-[370px] flex-col overflow-y-auto border-l border-hairline-2 bg-[#0b0d14] p-6">
            <button type="button" aria-label="Close inspector" onClick={() => select(null)} className="absolute top-4 right-4 rounded-md p-1.5 text-ink-2 hover:bg-white/10 hover:text-ink"><X className="size-4" /></button>
            {strand ? (
              <>
                <p className="flex items-center gap-2 pr-8 text-[13px] text-ink-2"><ModalityIcon strand={strand} />{strand.source}, {strand.timestamp}</p>
                <h2 className="mt-2 text-[19px] leading-snug font-semibold">{strand.title}</h2>
                <p className="mt-3 text-ink-2">{strand.summary}</p>
                <h3 className="head mt-6 text-[14px]">Memory strength</h3>
                <div className="mt-2.5 flex items-center gap-4"><span className="text-[28px] leading-none font-semibold">{strand.strength}</span><span className="h-[3px] flex-1 rounded-full bg-white/10"><span className="strand-bar block h-full rounded-full" style={{ ...glow(strand.modality), width: `${strand.strength}%` }} /></span></div>
                <p className="mt-2 text-[12.5px] text-ink-2">{activeIds.has(strand.id) ? `In context for ${state.label}` : `Not in use for ${state.label}`}{strand.ageDays ? `, last used ${strand.ageDays} days ago` : ", added today"}</p>
              </>
            ) : (
              <>
                <h2 className="mt-1 pr-8 text-[19px] font-semibold">{concept!.label}</h2>
                <p className="mt-2 text-ink-2">{concept!.summary}</p>
              </>
            )}
            <h3 className="head mt-6 text-[14px]">{strand ? "Connected edges" : "Strands on this concept"}</h3>
            <ul className="mt-1.5 -mx-2">
              {(strand ? linked.map((e) => ({ id: e.from === sel ? e.to : e.from, type: e.type, out: e.from === sel })) : all.filter((s) => s.concept === sel).map((s) => ({ id: s.id, type: null, out: true }))).map((x, i) => {
                const s = byId.get(x.id)!;
                return (
                  <li key={i}><button type="button" onClick={() => select(s.id)} onMouseEnter={() => setHover(null)} className="flex w-full items-center gap-2.5 rounded-md px-2 py-2 text-left text-[13.5px] text-ink hover:bg-white/[.06]">
                    {x.type ? <span className="meta flex w-[104px] items-center gap-1.5">{x.out ? <ArrowRight className="size-3" /> : <ArrowLeft className="size-3" />}{x.type}</span> : null}<ModalityIcon strand={s} /><span className="truncate">{s.short}</span>
                  </button></li>
                );
              })}
              {strand && !linked.length ? <li className="px-2 text-[13px] text-ink-2">No edges yet.</li> : null}
            </ul>
            {strand ? (
              <div className="mt-auto flex gap-2 pt-7">
                <button type="button" className="btn btn-ghost flex-1" onClick={() => (activeIds.has(strand.id) ? removeFromContext : addToContext)(strand.id)}>{activeIds.has(strand.id) ? "Leave out" : "Add to context"}</button>
                <button type="button" className="btn btn-gold flex-1" onClick={() => { addToContext(strand.id); nav("/weave"); }}>Weave it</button>
              </div>
            ) : null}
          </motion.aside>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
