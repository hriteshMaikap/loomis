import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Check, Copy, Download, Pencil, Plus, RefreshCw, Square, X } from "lucide-react";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { Link } from "react-router";
import { toast } from "sonner";
import { CiteContext, Cited, ModalityIcon, StrandId, citesIn, glow } from "@/components/strand";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Slider } from "@/components/ui/slider";
import { MODALITY, MODE_OUTPUTS, OUTPUT_MODES } from "@/data/mockData";
import { projections } from "@/data/projections";
import type { Draft, Projection, Strand } from "@/data/types";
import { assemble, parse, partial, prompt, schema, toMarkdown } from "@/lib/compose";
import { generate } from "@/lib/ollama";
import { cn } from "@/lib/utils";
import { Aperture } from "@/strands/Aperture";
import { Strands, type StrandsHandle } from "@/strands/Strands";
import { flow, type Strand2D } from "@/strands/geometry";
import { useBraids, useLoom, useSelection } from "@/store/useLoom";

const small = "flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[12px] text-ink-2 transition-colors hover:bg-white/10 hover:text-ink";

function Ask({ busy, onWeave, onStop }: { busy: boolean; onWeave: (q?: string) => void; onStop: () => void }) {
  const { output, setOutput, breadth, setBreadth, local, useModel, setUseModel } = useLoom();
  const { state } = useSelection();
  const [q, setQ] = useState("");
  const submit = (e: FormEvent) => { e.preventDefault(); onWeave(q.trim() || undefined); };
  return (
    <div className="flex flex-wrap items-end gap-x-6 gap-y-3 border-b border-hairline bg-[#0b0d14] px-5 py-3">
      <section>
        <h2 className="head mb-1.5 text-[12.5px]">I want to</h2>
        <div role="radiogroup" aria-label="What to make" className="flex gap-1.5">
          {MODE_OUTPUTS[state.mode].map((m) => <button key={m} type="button" role="radio" aria-checked={m === output} title={OUTPUT_MODES[m].blurb} onClick={() => setOutput(m)} className={cn("rounded-md border px-2.5 py-1.5 text-[12.5px] font-medium", m === output ? "border-gold/60 bg-gold/10 text-ink" : "border-hairline-2 text-ink-2 hover:text-ink")}>{OUTPUT_MODES[m].label}</button>)}
        </div>
      </section>
      <form onSubmit={submit} className="flex min-w-[280px] flex-1 gap-2">
        <input aria-label="Your own question" value={q} onChange={(e) => setQ(e.target.value)} disabled={!local.writer || !useModel}
          placeholder={local.writer && useModel ? "Or ask your own question" : "Own questions need the local model"} className="h-9 min-w-0 flex-1 rounded-md border border-hairline-2 bg-black/30 px-3 text-[13px] text-ink outline-none placeholder:text-ink-3 focus:border-gold/60 disabled:opacity-60" />
        {busy ? <button type="button" onClick={onStop} className="btn btn-ghost"><Square className="size-3.5" />Stop</button> : <button type="submit" className="btn btn-gold"><RefreshCw className="size-3.5" />Write</button>}
      </form>
      <section className="w-[210px]">
        <h2 className="head text-[12.5px]">Range</h2>
        <Slider aria-label="Focused to exploratory" className="mt-2.5 mb-1.5" value={[breadth]} onValueChange={([v]) => setBreadth(v)} />
        <div className="flex justify-between text-[11.5px] text-ink-3"><span>Focused</span><span>Exploratory</span></div>
      </section>
      <button type="button" role="switch" aria-checked={!!local.writer && useModel} disabled={!local.writer} onClick={() => setUseModel(!useModel)}
        title={local.writer ? "Runs on this computer through Ollama" : "Start Ollama to write with a small local model"} className={cn(small, "disabled:hover:bg-transparent")}>
        <span className={cn("size-2 rounded-full", local.writer && useModel ? "bg-emerald-400" : "bg-slate-600")} />{local.writer ? (useModel ? local.writer : "Model off") : "No local model"}
      </button>
    </div>
  );
}

function Ingredient({ s, why, hot, onRemove, onHover }: { s: Strand; why: string; hot: boolean; onRemove: () => void; onHover: (id: string | null) => void }) {
  return (
    <motion.li layout="position" initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} data-strand={s.id} data-lit onMouseEnter={() => onHover(s.id)} onMouseLeave={() => onHover(null)}
      className={cn("group relative flex items-center gap-2.5 rounded-r-lg bg-[#0b0d14] py-2 pr-1.5 pl-3.5", hot && "cite-pulse")}>
      <span aria-hidden className="strand-bar absolute inset-y-1 left-0 w-[2px] rounded-full" style={glow(s.modality)} />
      <ModalityIcon strand={s} />
      <span className="min-w-0 flex-1" title={s.claim}>
        <span className="block truncate text-[13px] font-medium text-ink">{s.short}</span>
        <span className="block truncate"><StrandId id={s.id} /> <span className="meta">{why}</span></span>
      </span>
      <button type="button" onClick={onRemove} aria-label={`Remove ${s.short}`} title="Leave this out" className={small}><X className="size-3.5" /></button>
    </motion.li>
  );
}

function AddFromMemory() {
  const { all, activeIds, ranked } = useSelection();
  const addToContext = useLoom((s) => s.addToContext);
  const options = ranked.filter((r) => !activeIds.has(r.id)).map((r) => all.find((s) => s.id === r.id)!);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="btn btn-ghost mt-3 !h-8 !px-3 !text-[13px]"><Plus className="size-3.5" />Add from memory</DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="max-h-[320px] w-[320px] border-hairline-2 bg-[#0b0d14] p-1.5">
        {options.map((s) => <DropdownMenuItem key={s.id} onSelect={() => addToContext(s.id)} className="gap-2.5"><ModalityIcon strand={s} /><span className="truncate">{s.short}</span><span className="meta ml-auto">{s.id}</span></DropdownMenuItem>)}
        {!options.length ? <p className="p-2 text-[13px] text-ink-2">Everything you saved is already in.</p> : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** One claim with its sources, and what the reader makes of it. */
function Sentence({ text, draftKey, byModel }: { text: string; draftKey: string; byModel: boolean }) {
  const key = `${draftKey}:${text}`;
  const verdict = useLoom((s) => s.verdicts[key]);
  const { judge, addStrand, addThread } = useLoom();
  const [fix, setFix] = useState<string | null>(null);
  const ids = citesIn(text);
  const bare = text.replace(/\s*\[S-\d+\]/g, "");
  const save = (e: FormEvent) => {
    e.preventDefault();
    const mine = fix!.trim();
    if (!mine) return;
    const id = addStrand({ title: mine.slice(0, 78), short: mine.slice(0, 26), modality: "note", source: "Your correction", timestamp: "Just now", summary: mine, claim: mine, entities: [], openQuestions: [], rawTokens: 60, tokenCount: 60, wovenTokens: 60, activationScore: 0.8, strength: 100, ageDays: 0, concept: "C-8" }, ids.map((to) => ({ to, type: "extends" as const })));
    judge(key, "corrected", ids);
    setFix(null);
    toast(`Saved as ${id}, in your words`, { description: "Write again to use it." });
  };
  return (
    <li className="group border-b border-hairline py-2.5 last:border-0">
      <p className={cn("text-[15px] leading-[1.7] text-[#d3d7e4]", verdict === "rejected" && "line-through opacity-45", verdict === "corrected" && "opacity-55")}>
        <Cited text={text} />
        {byModel && !ids.length ? <span className="ml-1.5 rounded bg-white/10 px-1.5 py-0.5 text-[11px] whitespace-nowrap text-ink-2">model's own guess</span> : null}
        {verdict ? <span className="meta ml-2">{{ kept: "Kept", rejected: "Rejected", corrected: "Replaced by your note" }[verdict]}</span> : null}
      </p>
      {fix === null ? (
        <div className="mt-1 flex h-6 gap-1 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
          <button type="button" className={small} onClick={() => judge(key, "kept", ids)}><Check className="size-3" />Keep</button>
          <button type="button" className={small} onClick={() => setFix(bare)}><Pencil className="size-3" />Correct</button>
          <button type="button" className={small} onClick={() => judge(key, "rejected", ids)}><X className="size-3" />Reject</button>
          <button type="button" className={small} onClick={() => { addThread(`Go deeper: ${bare}`, "next", ids[0]); toast("Added to open threads"); }}><Plus className="size-3" />Go deeper</button>
        </div>
      ) : (
        <form onSubmit={save} className="mt-2 flex gap-2">
          <input aria-label="Your correction" autoFocus value={fix} onChange={(e) => setFix(e.target.value)} className="h-8 min-w-0 flex-1 rounded-md border border-gold/60 bg-black/30 px-2.5 text-[13.5px] text-ink outline-none" />
          <button type="submit" className="btn btn-gold !h-8 !px-3">Save</button><button type="button" className="btn btn-ghost !h-8 !px-3" onClick={() => setFix(null)}>Cancel</button>
        </form>
      )}
    </li>
  );
}

function Document({ doc, draft, draftKey, used }: { doc: Projection; draft: Draft; draftKey: string; used: Strand[] }) {
  const addThread = useLoom((s) => s.addThread);
  const { state, byId } = useSelection();
  const sources = draft.used.map((id) => byId.get(id)!).filter(Boolean);
  const md = () => toMarkdown(doc, sources);
  const download = () => {
    const url = URL.createObjectURL(new Blob([md()], { type: "text/markdown" }));
    Object.assign(window.document.createElement("a"), { href: url, download: `${state.label.replace(/\W+/g, "-").toLowerCase()}.md` }).click();
    URL.revokeObjectURL(url);
  };
  const cited = new Set(doc.sections.flatMap((s) => s.sentences.flatMap(citesIn)));
  const extra = used.filter((s) => !cited.has(s.id));
  const byModel = draft.by === "model";
  return (
    <article className="max-w-[68ch]">
      <div className="mb-3 flex items-center gap-2 text-[12px] text-ink-3">
        <span>{byModel ? `Written by ${draft.model} on this computer. Check its citations.` : draft.by === "sample" ? "Sample draft" : "Assembled from your strands, no model"}</span>
        <button type="button" className={cn(small, "ml-auto")} onClick={() => navigator.clipboard.writeText(md()).then(() => toast("Copied as Markdown"))}><Copy className="size-3" />Copy</button>
        <button type="button" className={small} onClick={download}><Download className="size-3" />Export</button>
      </div>
      {draft.question ? <p className="mb-2 text-[13px] text-gold">{draft.question}</p> : null}
      <h1 className="text-[26px] leading-[1.2] font-semibold tracking-[-0.01em] text-ink">{doc.title}</h1>
      <p className="mt-3 text-[16px] leading-[1.6] text-ink-2"><Cited text={doc.thesis} /></p>
      {doc.sections.map((s) => (
        <section key={s.heading} className="mt-7">
          <h2 className="text-[16px] font-semibold text-ink">{s.heading}</h2>
          <ul>{s.sentences.map((t, i) => <Sentence key={`${i}-${t}`} text={t} draftKey={draftKey} byModel={byModel} />)}</ul>
        </section>
      ))}
      {extra.length && !byModel ? (
        <section className="mt-7">
          <h2 className="text-[16px] font-semibold text-ink">Also in your context</h2>
          <ul>{extra.map((s) => <Sentence key={s.id} text={`${s.claim.replace(/\.$/, "")} [${s.id}].`} draftKey={draftKey} byModel={false} />)}</ul>
        </section>
      ) : null}
      {doc.steps.length ? (
        <section className="mt-9">
          <h2 className="head text-[16px]">Next steps</h2>
          <ol className="mt-3">
            {doc.steps.map((t, i) => (
              <li key={t.text} className="flex items-baseline gap-4 border-t border-hairline py-2.5 text-[14.5px] text-ink"><span className="meta">{i + 1}</span><span className="flex-1">{t.text}</span><span className="text-[12.5px] whitespace-nowrap text-ink-3">{t.size}</span>
                <button type="button" className={small} onClick={() => { addThread(t.text, "next"); toast("Added to open threads"); }}><Plus className="size-3" />Track</button>
              </li>
            ))}
          </ol>
        </section>
      ) : null}
      <details className="mt-8 border-t border-hairline pt-3 pb-16 text-[13px] text-ink-2">
        <summary className="cursor-pointer text-ink-3 hover:text-ink">How this was built</summary>
        <ol className="mt-2 space-y-1">
          <li>Picked {draft.used.length} of your strands by focus, links and past feedback ({draft.selectMs} ms).</li>
          <li>{byModel ? `${draft.model} wrote the draft from those alone (${(draft.writeMs / 1000).toFixed(1)} s).` : draft.by === "sample" ? "Showing a hand-written sample, filtered to your strands." : "Laid out their claims and links without a model."}</li>
        </ol>
      </details>
    </article>
  );
}

export default function Weave() {
  const { output, breadth, braidId, closeBraid, removeFromContext, drafts, saveDraft, local, useModel } = useLoom();
  const { state, activated, activeIds, byId, edges, why, woven, candidate, selectMs } = useSelection();
  const braids = useBraids();
  const braid = braids.find((b) => b.id === braidId);
  const [hovered, setHovered] = useState<string | null>(null);
  const [stream, setStream] = useState<{ key: string; text: string } | null>(null);
  const root = useRef<HTMLDivElement>(null), list = useRef<HTMLDivElement>(null), ring = useRef<HTMLDivElement>(null), lines = useRef<StrandsHandle>(null);
  const abort = useRef<AbortController | null>(null);
  const key = `${state.id}:${output}`;
  useEffect(() => () => abort.current?.abort(), []);

  /** The sample draft, trimmed to what is in context, or one assembled from the strands. */
  const offline = useCallback((question?: string): Draft => {
    const sample = state.seeds.length ? projections[state.id]?.[output] : undefined;
    const sections = sample?.sections.map((s) => ({ ...s, sentences: s.sentences.filter((t) => citesIn(t).every((id) => activeIds.has(id))) })).filter((s) => s.sentences.length);
    const enough = !!sections?.length;
    return { doc: enough ? { ...sample!, sections: sections! } : assemble(output, state, activated, edges), used: activated.map((s) => s.id), by: enough ? "sample" : "assembled", question, selectMs, writeMs: 0, at: Date.now() };
  }, [state, output, activated, activeIds, edges, selectMs]);

  const write = async (question?: string) => {
    if (!activated.length) return;
    if (!local.writer || !useModel) { saveDraft(key, offline(question)); return; }
    abort.current?.abort();
    const ctl = (abort.current = new AbortController());
    const used = activated.map((s) => s.id);
    const t0 = performance.now();
    setStream({ key, text: "" });
    try {
      const text = await generate(local.writer, prompt(output, state, activated, question), { format: schema(used), signal: ctl.signal, onText: (t) => setStream({ key, text: t }) });
      const doc = parse(text, used);
      if (!doc.sections.some((s) => s.sentences.length)) throw new Error("The model's answer could not be read. Try again.");
      saveDraft(key, { doc, used, by: "model", model: local.writer, question, selectMs, writeMs: Math.round(performance.now() - t0), at: Date.now() });
    } catch (e) {
      if (!ctl.signal.aborted) toast("Could not write with the local model", { description: e instanceof Error ? e.message : undefined });
    } finally {
      if (abort.current === ctl) setStream(null);
    }
  };

  const draft = drafts[key] ?? offline();
  const writing = stream?.key === key;
  const added = activated.filter((s) => !draft.used.includes(s.id)).length;
  const gone = draft.used.filter((id) => !activeIds.has(id)).length;
  const stale = !!drafts[key] && added + gone > 0;
  const live = writing ? partial(stream.text) : null;
  const used = draft.used.map((id) => byId.get(id)!).filter(Boolean);

  const lookup = useCallback((id: string) => byId.get(id), [byId]);
  const colorOf = useRef(lookup);
  colorOf.current = lookup;
  /** Filaments start wherever the ingredient rows currently are on screen. */
  const build = useCallback((): Strand2D[] => {
    const R = root.current?.getBoundingClientRect(), L = list.current?.getBoundingClientRect(), A = ring.current?.getBoundingClientRect();
    if (!R || !L || !A) return [];
    const cx = A.left + A.width / 2 - R.left, cy = A.top + A.height / 2 - R.top;
    const out: Strand2D[] = [];
    list.current!.querySelectorAll<HTMLElement>("[data-strand]").forEach((el) => {
      const r = el.getBoundingClientRect(), y = r.top + r.height / 2;
      const s = colorOf.current(el.dataset.strand!);
      if (!s || y < L.top || y > L.bottom) return;
      out.push({ id: s.id, color: MODALITY[s.modality].color, points: flow({ x: r.right - R.left + 4, y: y - R.top }, { x: cx, y: cy }) });
    });
    const end = cx + A.width / 2 + 26;
    out.push({ id: "out", color: "#F5C451", solid: true, width: 1.5, points: [{ x: cx, y: cy }, { x: (cx + end) / 2, y: cy }, { x: end, y: cy }] });
    return out;
  }, []);
  const signature = activated.map((s) => s.id).join();
  useLayoutEffect(() => {
    let raf = 0; const t0 = performance.now();
    const tick = () => { lines.current?.rebuild(); if (performance.now() - t0 < 900) raf = requestAnimationFrame(tick); };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [signature]);
  const levels = useMemo(() => {
    const l: Record<string, number> = { out: activated.length ? 1 : 0 };
    activated.forEach((s) => { l[s.id] = !hovered ? 1 : hovered === s.id ? 1.5 : 0.25; });
    return l;
  }, [activated, hovered]);

  const show = useCallback((id: string | null) => { setHovered(id); if (id) list.current?.querySelector(`[data-strand="${id}"]`)?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, []);

  return (
    <CiteContext value={{ hovered, setHovered: show, onPick: show, lookup }}>
      <div className="flex h-full flex-col">
        <Ask busy={writing} onWeave={write} onStop={() => { abort.current?.abort(); setStream(null); }} />
        <div ref={root} className="relative grid min-h-0 flex-1 grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <section aria-label="Ingredients" className="flex min-h-0 min-w-0 flex-col pt-5 pl-5">
            <h2 className="head text-[15px]">Ingredients</h2>
            <p className="meta mt-1">{activated.length} strands, {woven.toLocaleString()} tokens instead of {candidate.toLocaleString()}</p>
            <LayoutGroup>
              <motion.div layoutScroll ref={list} onScroll={() => lines.current?.rebuild()} className="mt-3 min-h-0 flex-1 overflow-x-hidden overflow-y-auto pb-6 [scrollbar-width:none]">
                <ul className="space-y-1.5 pl-1">{activated.map((s) => <Ingredient key={s.id} s={s} why={why.get(s.id)!} hot={hovered === s.id} onHover={setHovered} onRemove={() => removeFromContext(s.id)} />)}</ul>
                <AddFromMemory />
              </motion.div>
            </LayoutGroup>
          </section>
          <section aria-label="Draft" className="relative flex min-h-0 min-w-0 pl-[132px]">
            <div ref={ring} className="absolute top-[38%] left-[14px] z-10 w-[92px] -translate-y-1/2"><Aperture open={writing ? 0.15 : 0.12 + (breadth / 100) * 0.88} /></div>
            <div className="relative min-w-0 flex-1 bg-[#0b0d14]">
              <span aria-hidden className="absolute inset-y-0 left-0 w-px" style={{ background: "#F5C451", opacity: 0.55 }} />
              <div className="h-full overflow-y-auto px-8 pt-5">
                <AnimatePresence>
                  {stale && !writing ? (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                      <div className="mb-4 flex items-center justify-between gap-4 rounded-lg bg-gold/10 py-2 pr-2 pl-4 text-[13px] text-ink">
                        <span>Ingredients changed since this draft: {added} added, {gone} removed.</span>
                        <button type="button" onClick={() => write(draft.question)} className="btn btn-gold !h-8 !px-3"><RefreshCw className="size-3.5" />Write again</button>
                      </div>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
                {braid ? <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/[.07] py-1 pr-1.5 pl-3 text-[12.5px] text-ink">From the braid “{braid.title}”<button type="button" aria-label="Dismiss braid label" onClick={closeBraid} className="rounded-full p-0.5 text-ink-2 hover:bg-white/10"><X className="size-3" /></button></p> : null}
                {!activated.length ? (
                  <div className="text-ink-2"><p className="text-[17px] text-ink">Not enough in memory for this yet.</p><p className="mt-1">Add a strand on the left, or <Link to="/capture" className="text-gold hover:underline">capture something</Link> about “{state.goal || state.label}”.</p></div>
                ) : writing ? (
                  <div aria-live="polite" className="max-w-[68ch] pb-16">
                    <p className="meta mb-3 animate-pulse">{local.writer} is writing from {activated.length} strands</p>
                    <h1 className="text-[26px] font-semibold text-ink">{live!.title}</h1>
                    {live!.lines.map((t, i) => <p key={i} className="mt-3 text-[15px] leading-[1.75] text-[#d3d7e4]">{t}</p>)}
                  </div>
                ) : <Document doc={draft.doc} draft={draft} draftKey={key} used={used} />}
              </div>
            </div>
          </section>
          <Strands ref={lines} build={build} levels={levels} className="z-[5]" />
        </div>
      </div>
    </CiteContext>
  );
}
