import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { ArrowRight, Check, CornerDownLeft, Plus } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Link, useLocation, useNavigate } from "react-router";
import { toast } from "sonner";
import { Converge } from "@/components/Converge";
import { FocusCard } from "@/components/FocusCard";
import { ModalityIcon, StrandTile } from "@/components/strand";
import { MODALITY } from "@/data/mockData";
import type { Braid, Strand } from "@/data/types";
import { extract } from "@/lib/extract";
import { cn } from "@/lib/utils";
import { addressOf } from "@/lib/workspace";
import { useBraids, useLoom, useSelection, useThreads } from "@/store/useLoom";

function describe(b: Braid, get: (id: string) => Strand) {
  const n = new Map<string, number>();
  b.strandIds.forEach((id) => { const s = get(id), k = s.modality === "media" ? (s.source.startsWith("Voice") ? "memo" : "photo") : MODALITY[s.modality].label.toLowerCase(); n.set(k, (n.get(k) ?? 0) + 1); });
  return [...n].map(([m, k]) => `${k} ${m}${k > 1 ? "s" : ""}`).join(" + ");
}

function BraidRow({ braid, get, onOpen, onPick }: { braid: Braid; get: (id: string) => Strand; onOpen: () => void; onPick: (id: string) => void }) {
  const sources = useMemo(() => braid.strandIds.map(get), [braid, get]);
  return (
    <motion.section initial={{ opacity: 0.25, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.4 }} transition={{ duration: 0.45 }}
      className="grid grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] items-center border-t border-hairline py-6">
      <Converge sources={sources} row={sources.length > 3 ? 32 : 40} labels={138} ring={56} ringAt={0.72} onPick={onPick} />
      <div className="border-l border-gold/70 py-1 pl-6">
        <h3 className="head text-[18px] text-ink">{braid.title}</h3>
        <p className="mt-1 text-[13px] text-ink-3">{describe(braid, get)}</p>
        <p className="mt-2 text-[14px] text-ink-2">{braid.insight}</p>
        <button type="button" onClick={onOpen} className="btn btn-ghost mt-4 !h-8 !px-3 !text-[13px]">Open in Weave <ArrowRight className="size-3.5" /></button>
      </div>
    </motion.section>
  );
}

function QuickCapture() {
  const { addStrand, local, useModel } = useLoom();
  const { state, all } = useSelection();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim() || busy) return;
    setBusy(true);
    const { strand, edges } = await extract(text, all, useModel ? local : { ...local, writer: null });
    const id = addStrand(strand, edges.map(({ to, type }) => ({ to, type })));
    toast(`${id} joined ${state.label}`, { description: edges.length ? `Linked to ${edges.map((x) => x.to).join(", ")}` : "No close links yet." });
    setText(""); setBusy(false);
  };
  return (
    <form onSubmit={submit} className="absolute bottom-5 left-1/2 z-20 flex w-[min(620px,60%)] -translate-x-1/2 items-center gap-2 rounded-lg border border-hairline-2 bg-[#0b0d14] py-1.5 pr-1.5 pl-4 focus-within:border-gold/60">
      <input aria-label="Quick capture" value={text} onChange={(e) => setText(e.target.value)} placeholder={`Drop a thought or a link into ${state.label}`}
        className="h-9 min-w-0 flex-1 bg-transparent text-[14px] text-ink outline-none placeholder:text-ink-3" />
      <button type="submit" disabled={!text.trim() || busy} className="btn btn-gold !h-9">{busy ? "Reading" : <>Capture <CornerDownLeft className="size-3.5" /></>}</button>
    </form>
  );
}

function Rail() {
  const { byId, activeIds, state } = useSelection();
  const { captured, closeThread, addThread, addToContext } = useLoom();
  const threads = useThreads();
  const nav = useNavigate();
  const { hash } = useLocation();
  const [text, setText] = useState("");
  const [showAll, setShowAll] = useState(false);
  const recent = [...captured].reverse().slice(0, 3);
  const submit = (e: FormEvent) => { e.preventDefault(); if (!text.trim()) return; addThread(text.trim(), text.includes("?") ? "question" : "next"); setText(""); };
  return (
    <aside className="min-h-0 overflow-y-auto border-l border-hairline bg-[#0b0d14] px-5 py-6">
      <section id="threads" className={cn("-mx-2 rounded-lg px-2 transition-colors", hash === "#threads" && "bg-white/[.04]")}>
        <h2 className="head text-[14px]">Open threads</h2>
        <p className="mt-1 text-[12.5px] text-ink-3">Questions your sources leave open, and things you want to do.</p>
        <form onSubmit={submit} className="mt-3 flex gap-1.5">
          <input aria-label="Add a thread" value={text} onChange={(e) => setText(e.target.value)} placeholder="Add a question or next step" className="h-8 min-w-0 flex-1 rounded-md border border-hairline-2 bg-black/30 px-2.5 text-[13px] text-ink outline-none placeholder:text-ink-3 focus:border-gold/60" />
          <button type="submit" aria-label="Add thread" disabled={!text.trim()} className="btn btn-ghost !h-8 !px-2"><Plus className="size-3.5" /></button>
        </form>
        <ul className="mt-2">
          <AnimatePresence initial={false}>
            {threads.slice(0, showAll ? undefined : 6).map((t) => {
              const s = t.strandId ? byId.get(t.strandId) : undefined;
              return (
                <motion.li key={t.key} layout exit={{ opacity: 0, x: 30 }} className="group relative border-b border-hairline py-3 last:border-0">
                  <p className="pr-8 text-[13.5px] leading-snug text-ink">{t.text}</p>
                  <p className="mt-1.5 flex items-center gap-1.5 text-[12px] text-ink-3">
                    <span>{t.kind === "question" ? "Question" : "Next step"}</span>
                    {s ? <button type="button" onClick={() => { addToContext(s.id); nav(addressOf(state)); }} className="flex min-w-0 items-center gap-1.5 transition-colors hover:text-ink"><ModalityIcon strand={s} className="size-3" /><span className="truncate">{s.short}</span><ArrowRight className="size-3 shrink-0 opacity-0 transition-opacity group-hover:opacity-100" /></button> : null}
                  </p>
                  <button type="button" aria-label={`Close thread: ${t.text}`} title="Done" onClick={() => closeThread(t.key)} className="absolute top-2.5 right-0 rounded-md p-1.5 text-ink-3 transition-colors hover:bg-white/10 hover:text-ink"><Check className="size-3.5" /></button>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
        {threads.length > 6 ? <button type="button" onClick={() => setShowAll(!showAll)} className="text-[12px] text-ink-3 hover:text-ink">{showAll ? "Show fewer" : `${threads.length - 6} more`}</button> : null}
        {!threads.length ? <p className="mt-2 text-[13px] text-ink-2">Nothing is open. New threads appear as you capture and write.</p> : null}
      </section>
      {recent.length ? (
        <section className="mt-8">
          <h2 className="head text-[14px]">Just captured</h2>
          <div className="mt-3 space-y-2">{recent.map((s) => <StrandTile key={s.id} strand={s} lit={activeIds.has(s.id)} />)}</div>
        </section>
      ) : null}
    </aside>
  );
}

/** The Overview of a loom: its focus, what is coming together, and what is still open. */
export default function Loom() {
  const { state, activated, byId, woven } = useSelection();
  const braids = useBraids();
  const openBraid = useLoom((s) => s.openBraid);
  const nav = useNavigate();
  const { hash } = useLocation();
  const get = useCallback((id: string) => byId.get(id)!, [byId]);
  useEffect(() => { if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ block: "nearest" }); }, [hash]);
  return (
    <div className="grid h-full grid-cols-[minmax(0,1fr)_310px]">
      <div className="relative min-h-0">
        <div className="h-full overflow-x-hidden overflow-y-auto pb-28">
          <div key={state.id} className="px-8 pt-6">
            <div className="flex items-end justify-between gap-6">
              <h1 className="head text-[30px] !tracking-[-0.03em]">{state.label}</h1>
              <p className="meta">{activated.length} {activated.length === 1 ? "strand" : "strands"} in context, {woven.toLocaleString()} tokens</p>
            </div>
            <div className="mt-4"><FocusCard project={state} /></div>
            <h2 className="head mt-8 mb-3 text-[15px]">What is coming together</h2>
            {braids.map((b) => <BraidRow key={b.id} braid={b} get={get} onOpen={() => { openBraid(b); nav(addressOf(state)); }} onPick={(id) => nav(`/memory?strand=${id}`)} />)}
            {!braids.length ? (
              <div className="border-t border-hairline py-8 text-ink-2">
                <p className="text-[16px] text-ink">{activated.length ? "Nothing is linked yet." : "Your memory has little on this so far."}</p>
                <p className="mt-1">Capture a few things about “{state.goal || state.label}” and links will form here. <Link to="/capture" className="text-gold hover:underline">Capture something</Link></p>
              </div>
            ) : null}
          </div>
        </div>
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-void to-transparent" />
        <QuickCapture />
      </div>
      <Rail />
    </div>
  );
}
