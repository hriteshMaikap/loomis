import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { ArrowRight, Check, CornerDownLeft, RotateCcw } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useLocation, useNavigate } from "react-router";
import { toast } from "sonner";
import { Converge } from "@/components/Converge";
import { ModalityIcon, StrandTile } from "@/components/strand";
import { MODALITY } from "@/data/mockData";
import type { Braid, Strand } from "@/data/types";
import { extract } from "@/lib/extract";
import { cn } from "@/lib/utils";
import { useLoom, useOpenQuestions, useSelection } from "@/store/useLoom";

function describe(b: Braid, get: (id: string) => Strand) {
  const n = new Map<string, number>();
  b.strandIds.forEach((id) => { const s = get(id), k = s.modality === "media" ? (s.source.startsWith("Voice") ? "memo" : "photo") : MODALITY[s.modality].label.toLowerCase(); n.set(k, (n.get(k) ?? 0) + 1); });
  return [...n].map(([m, k]) => `${k} ${m}${k > 1 ? "s" : ""}`).join(" + ");
}

function Braids() {
  const { state, byId } = useSelection();
  const openBraid = useLoom((s) => s.openBraid);
  const nav = useNavigate();
  const get = useCallback((id: string) => byId.get(id)!, [byId]);
  return (
    <div className="px-8">
      {state.emergingBraids.map((b) => <BraidRow key={b.id} braid={b} get={get} onOpen={() => { openBraid(b.id); nav("/weave"); }} onPick={(id) => nav(`/memory?strand=${id}`)} />)}
    </div>
  );
}

function BraidRow({ braid, get, onOpen, onPick }: { braid: Braid; get: (id: string) => Strand; onOpen: () => void; onPick: (id: string) => void }) {
  const sources = useMemo(() => braid.strandIds.map(get), [braid, get]);
  return (
    <section className="grid grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] items-center border-t border-hairline py-5">
      <Converge sources={sources} row={sources.length > 3 ? 32 : 40} labels={138} ring={56} ringAt={0.72} onPick={onPick} />
      <div className="border-l border-gold/70 py-1 pl-6">
        <h3 className="head text-[18px] text-ink">{braid.title}</h3>
        <p className="mt-1 text-[13px] text-ink-3">{describe(braid, get)}</p>
        <p className="mt-2 text-[14px] text-ink-2">{braid.insight}</p>
        <button type="button" onClick={onOpen} className="btn btn-ghost mt-4 !h-8 !px-3 !text-[13px]">Open in Synthesis Studio <ArrowRight className="size-3.5" /></button>
      </div>
    </section>
  );
}

function QuickCapture() {
  const { stateId, addStrand } = useLoom();
  const { state } = useSelection();
  const [text, setText] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    const { strand, edges } = extract(text, stateId);
    const id = addStrand(strand, edges.map(({ to, type }) => ({ to, type })));
    toast(`${id} joined ${state.label}`, { description: `Linked to ${edges.map((x) => x.to).join(", ")}` });
    setText("");
  };
  return (
    <form onSubmit={submit} className="absolute bottom-5 left-1/2 z-20 flex w-[min(620px,60%)] -translate-x-1/2 items-center gap-2 rounded-lg border border-hairline-2 bg-[#0b0d14] py-1.5 pr-1.5 pl-4 focus-within:border-gold/60">
      <input aria-label="Quick capture" value={text} onChange={(e) => setText(e.target.value)} placeholder="Drop a thought or a link into this timeline"
        className="h-9 min-w-0 flex-1 bg-transparent text-[14px] text-ink outline-none placeholder:text-ink-3" />
      <button type="submit" disabled={!text.trim()} className="btn btn-gold !h-9">Capture <CornerDownLeft className="size-3.5" /></button>
    </form>
  );
}

function Rail() {
  const { all, activeIds } = useSelection();
  const { session, reactivate, resolve, setOverride } = useLoom();
  const questions = useOpenQuestions();
  const nav = useNavigate();
  const { hash } = useLocation();
  const dormant = all.filter((s) => s.strength < 40).sort((a, b) => a.strength - b.strength);
  const recent = [...session].reverse().slice(0, 3);
  return (
    <aside className="min-h-0 overflow-y-auto border-l border-hairline bg-[#0b0d14] px-5 py-6">
      {recent.length ? (
        <section className="mb-8">
          <h2 className="head text-[14px]">Just captured</h2>
          <div className="mt-3 space-y-2">
            <AnimatePresence initial={false}>
              {recent.map((s) => <motion.div key={s.id} layout initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }}><StrandTile strand={s} lit={activeIds.has(s.id)} /></motion.div>)}
            </AnimatePresence>
          </div>
        </section>
      ) : null}
      <section id="questions" className={cn("-mx-2 rounded-lg px-2 transition-colors", hash === "#questions" && "bg-white/[.04]")}>
        <h2 className="head text-[14px]">Unresolved questions</h2>
        <ul className="mt-2">
          <AnimatePresence initial={false}>
            {questions.slice(0, 5).map(({ q, strand }) => (
              <motion.li key={q} layout exit={{ opacity: 0, x: 30 }} className="group relative border-b border-hairline py-3 last:border-0">
                <p className="pr-8 text-[13.5px] leading-snug text-ink">{q}</p>
                <button type="button" onClick={() => { setOverride(strand.id, "pin"); nav("/weave"); }} className="mt-1.5 flex items-center gap-1.5 text-[12px] text-ink-3 transition-colors hover:text-ink">
                  <ModalityIcon strand={strand} className="size-3" />{strand.short}<ArrowRight className="size-3 opacity-0 transition-opacity group-hover:opacity-100" />
                </button>
                <button type="button" aria-label={`Mark resolved: ${q}`} title="Mark resolved" onClick={() => resolve(q)} className="absolute top-2.5 right-0 rounded-md p-1.5 text-ink-3 transition-colors hover:bg-white/10 hover:text-ink"><Check className="size-3.5" /></button>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
        {questions.length > 5 ? <p className="text-[12px] text-ink-3">{questions.length - 5} more in this state</p> : null}
        {!questions.length ? <p className="mt-2 text-[13px] text-ink-2">Every question in this state is answered. New ones appear as you capture.</p> : null}
      </section>
      <section className="mt-8">
        <h2 className="head text-[14px]">Dormant strands</h2>
        <ul className="mt-2">
          <AnimatePresence initial={false}>
            {dormant.map((s) => (
              <motion.li key={s.id} layout exit={{ opacity: 0, scale: 0.96 }} className="border-b border-hairline py-3 last:border-0">
                <div className="flex items-center gap-2 text-[13.5px] text-ink"><ModalityIcon strand={s} /><span className="truncate">{s.short}</span>
                  <button type="button" onClick={() => { reactivate(s.id); toast(`${s.short} is lit again`, { description: "Strength restored and pinned to this state." }); }} className="ml-auto flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[12px] font-medium text-gold transition-colors hover:bg-gold/15"><RotateCcw className="size-3" />Reactivate</button>
                </div>
                <div className="mt-2 flex items-center gap-3">
                  <span className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/10"><span className="block h-full rounded-full bg-slate-400" style={{ width: `${s.strength}%` }} /></span>
                  <span className="meta">{s.strength}%, {s.ageDays}d</span>
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
        {!dormant.length ? <p className="mt-2 text-[13px] text-ink-2">Nothing is fading right now.</p> : null}
      </section>
    </aside>
  );
}

export default function Loom() {
  const { state, activated, woven } = useSelection();
  const { hash } = useLocation();
  useEffect(() => { if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ block: "nearest" }); }, [hash]);
  return (
    <div className="grid h-full grid-cols-[minmax(0,1fr)_310px]">
      <div className="relative min-h-0">
        <div className="h-full overflow-x-hidden overflow-y-auto pb-28">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={state.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }}>
              <div className="px-8 pt-[clamp(18px,3vh,32px)]">
                <h1 className="head text-[32px] !tracking-[-0.03em]">{state.label}</h1>
                <div className="mt-2.5 flex items-end justify-between gap-10">
                  <div>
                    <p className="text-[16px] text-ink">{state.focus}</p>
                    <p className="mt-1.5 text-[13px] text-ink-2">{state.constraints.join("  ·  ")}</p>
                  </div>
                  <p className="meta shrink-0 text-right"><span className="text-[26px] leading-none font-semibold text-gold">{activated.length}</span><br />active strands, {woven.toLocaleString()} tok</p>
                </div>
              </div>
              <h2 className="sr-only">Emerging braids</h2>
              <div className="mt-7"><Braids /></div>
            </motion.div>
          </AnimatePresence>
        </div>
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-void to-transparent" />
        <QuickCapture />
      </div>
      <Rail />
    </div>
  );
}
