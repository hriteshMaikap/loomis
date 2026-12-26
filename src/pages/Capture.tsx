import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent } from "react";
import { ArrowRight, AudioLines, FileText, Image, Link2, NotebookPen, Upload } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { ModalityIcon, glow } from "@/components/strand";
import { MODALITY, samples } from "@/data/mockData";
import type { CaptureSample } from "@/data/types";
import { extract, type Extraction } from "@/lib/extract";
import { readFile } from "@/lib/readFile";
import { cn } from "@/lib/utils";
import { Aperture } from "@/strands/Aperture";
import { Strands } from "@/strands/Strands";
import { flow, type Strand2D } from "@/strands/geometry";
import { useLoom, useSelection } from "@/store/useLoom";

type Mode = CaptureSample["mode"];
const MODES: { id: Mode; icon: typeof FileText; hint: string }[] = [
  { id: "Note", icon: NotebookPen, hint: "Write it the way you would say it" },
  { id: "URL / X", icon: Link2, hint: "Paste a link or a whole thread" },
  { id: "PDF", icon: FileText, hint: "Drop a paper here" },
  { id: "Image", icon: Image, hint: "Drop a sketch, slide or whiteboard photo" },
  { id: "Audio", icon: AudioLines, hint: "Drop a voice memo" },
];
const FORCE: Partial<Record<Mode, Parameters<typeof extract>[3]>> = {
  Note: { modality: "note", source: "Quick note" }, PDF: { modality: "paper", source: "PDF" },
  Image: { modality: "media", source: "Photo" }, Audio: { modality: "media", source: "Voice memo" },
};

const TYPES = ["supports", "extends", "contradicts"] as const;

function Sketch() {
  const box = (x: number, y: number, t: string) => <g key={t}><path d={`M${x} ${y + 2}l118 -3 2 48 -121 2z`} /><text x={x + 60} y={y + 30} textAnchor="middle" fill="#d9e0ee" stroke="none" fontSize="15" fontFamily="Inter">{t}</text></g>;
  return (
    <svg viewBox="0 0 520 220" className="w-full" fill="none" stroke="#cfd8ea" strokeWidth="1.8" strokeLinecap="round" role="img" aria-label="Whiteboard sketch of a loop: capture, graph, pruner, weave">
      {box(12, 30, "capture")}{box(200, 28, "graph")}{box(388, 30, "pruner")}{box(388, 148, "weave")}
      <path d="M135 54c20 -4 40 2 60 -1m-9 -6 9 6-9 7M323 53c20 3 40 -3 60 0m-9 -7 9 7-9 6M448 84c2 20-3 40 0 60m-7-9 7 9 6-9" />
      <path d="M384 174C300 190 262 150 258 84m-7 9 7-9 6 9" strokeDasharray="6 7" stroke="#B5E655" />
      <text x="190" y="176" fill="#B5E655" stroke="none" fontSize="14" fontFamily="Inter">cited = stronger</text>
    </svg>
  );
}
const WAVE = Array.from({ length: 84 }, (_, i) => 6 + Math.abs(Math.sin(i * 0.41) * Math.sin(i * 0.13 + 1) * 40) + ((i * 37) % 9));

function EdgeFan({ data, onType }: { data: Extraction; onType: (i: number) => void }) {
  const { byId } = useSelection();
  const row = 52, H = data.edges.length * row;
  const build = useCallback((w: number, h: number): Strand2D[] => data.edges.map((e, i) => ({
    id: e.to, color: MODALITY[byId.get(e.to)!.modality].color, points: flow({ x: 16, y: h / 2 }, { x: Math.min(230, w * 0.38), y: i * row + row / 2 }),
  })), [data, byId]);
  return (
    <div className="relative" style={{ height: H }}>
      <Strands build={build} />
      <span aria-hidden className="strand-bar absolute top-1/2 left-3 size-2 -translate-y-1/2 rounded-full" style={glow(data.strand.modality)} />
      {data.edges.map((e, i) => {
        const s = byId.get(e.to)!;
        return (
          <motion.div key={e.to} initial={{ opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.35 + i * 0.09 }} className="absolute right-0 left-[min(246px,40%)] flex flex-col justify-center" style={{ top: i * row, height: row }}>
            <span className="flex items-center gap-2 text-[13.5px] text-ink"><button type="button" title="Change the link type" onClick={() => onType(i)} className="meta rounded px-1 !text-ink hover:bg-white/10">{e.type} →</button><ModalityIcon strand={s} /><span className="truncate">{s.short}</span></span>
            <span className="truncate text-[12.5px] text-ink-3">{e.why}</span>
          </motion.div>
        );
      })}
    </div>
  );
}

const rise = (i: number) => ({ initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, transition: { delay: 0.05 + i * 0.09 } });

export default function Capture() {
  const { addStrand, local, useModel } = useLoom();
  const { all, state } = useSelection();
  const run_ = useRef(0);
  const nav = useNavigate();
  const [mode, setMode] = useState<Mode>("Note");
  const [text, setText] = useState("");
  const [sample, setSample] = useState<string | null>(null);
  const [phase, setPhase] = useState<"idle" | "scan" | "done">("idle");
  const [result, setResult] = useState<Extraction | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const timer = useRef(0);
  const file = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  const reset = () => { run_.current++; clearTimeout(timer.current); setPhase("idle"); setResult(null); setSaved(null); setSample(null); };
  /** A newer run, or a reset, makes an older answer irrelevant. */
  const run = async (job: () => Promise<Extraction>) => {
    const mine = ++run_.current;
    clearTimeout(timer.current);
    setSaved(null); setResult(null); setPhase("scan");
    try {
      const data = await job();
      if (mine === run_.current) { setResult(data); setPhase("done"); }
    } catch (e) {
      if (mine === run_.current) setPhase("idle");
      toast("Could not read that", { description: e instanceof Error ? e.message : undefined });
    }
  };
  const read = (t: string, m: Mode) => extract(t, all, useModel ? local : { ...local, writer: null }, FORCE[m]);
  const load = (s: CaptureSample) => {
    setMode(s.mode); setText(s.input); setSample(s.id);
    run(() => new Promise((done) => { timer.current = window.setTimeout(() => done({ ...s, by: "Prepared sample" }), 700); }));
  };
  const takeFile = async (f: File, m: Mode) => {
    reset(); setMode(m);
    let body: string | null = null;
    try { body = await readFile(f); } catch { toast("That file could not be opened"); return; }
    if (body === null) {
      // No text to read here: the user says what it is, and that is what gets remembered.
      setFileName(f.name); setText("");
      return;
    }
    setFileName(null); setText(body);
    run(() => read(body, m));
  };
  const drop = (e: DragEvent) => {
    e.preventDefault(); setOver(false);
    const f = e.dataTransfer.files[0];
    if (f) takeFile(f, f.type.startsWith("image") ? "Image" : f.type.startsWith("audio") ? "Audio" : "PDF");
    else { const t = e.dataTransfer.getData("text"); if (t) { reset(); setText(t); setMode(/^https?:/.test(t) ? "URL / X" : "Note"); } }
  };
  const typed = mode === "Note" || mode === "URL / X" || !!fileName;
  const weave = () => {
    if (!result) return;
    const id = addStrand(result.strand, result.edges.map(({ to, type }) => ({ to, type })));
    setSaved(id);
    toast(`${id} added to your graph`, { description: `${result.edges.length} links, saved for ${state.label}.` });
  };
  const color = useMemo(() => (result ? MODALITY[result.strand.modality] : null), [result]);
  const active = MODES.find((m) => m.id === mode)!;

  return (
    <div className="grid h-full grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)]">
      <section className="flex min-h-0 flex-col overflow-y-auto px-8 py-7">
        <h1 className="head text-[26px]">Capture</h1>
        <p className="mt-1.5 max-w-[48ch] text-ink-2">Bring it in as it is. It is saved for {state.label}, so loomis knows why you kept it.</p>
        <div role="group" aria-label="Input type" className="mt-6 flex gap-1">
          {MODES.map((m) => (
            <button key={m.id} type="button" aria-pressed={mode === m.id} onClick={() => { if (m.id !== mode) { reset(); setText(""); setFileName(null); setMode(m.id); } }}
              className={cn("relative flex items-center gap-2 rounded-md px-3 py-2 text-[13px] font-medium transition-colors", mode === m.id ? "text-ink" : "text-ink-3 hover:text-ink")}>
              {mode === m.id ? <motion.span layoutId="capmode" className="absolute inset-0 rounded-md bg-white/10" /> : null}
              <m.icon className="relative size-4" /><span className="relative">{m.id}</span>
            </button>
          ))}
        </div>
        <div onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={drop}
          className={cn("relative mt-3 min-h-[260px] flex-1 overflow-hidden rounded-xl border border-dashed bg-[#090b11] transition-colors", over ? "border-gold bg-gold/5" : "border-hairline-2")}>
          {typed ? (
            <textarea aria-label={active.hint} value={text} onChange={(e) => { setText(e.target.value); if (phase !== "idle") reset(); }} placeholder={fileName ? `${fileName}: loomis cannot read this file type yet. Say what is in it, or paste the transcript.` : mode === "URL / X" ? "Paste the link and the text you want to keep from it" : active.hint}
              className="absolute inset-0 h-full w-full resize-none bg-transparent p-6 text-[15px] leading-[1.75] text-ink outline-none placeholder:text-ink-3" />
          ) : text ? (
            <div className="absolute inset-0 flex flex-col gap-5 overflow-y-auto p-6">
              {sample === "sketch" ? <Sketch /> : null}
              {mode === "Audio" ? <div className="flex h-20 items-center gap-[3px]" aria-hidden>{WAVE.map((v, i) => <span key={i} className="flex-1 rounded-full bg-slate-400" style={{ height: v }} />)}</div> : null}
              <p className={cn("whitespace-pre-line text-ink", sample === "sketch" ? "meta" : "text-[15px] leading-[1.75]")}>{text}</p>
            </div>
          ) : (
            <button type="button" onClick={() => file.current?.click()} className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-ink-2 transition-colors hover:text-ink">
              <Upload className="size-6" strokeWidth={1.4} /><span className="text-[15px]">{active.hint}</span><span className="text-[13px] text-ink-3">or choose a file</span>
            </button>
          )}
          <input ref={file} type="file" hidden accept={mode === "PDF" ? ".pdf,.txt,.md" : mode === "Image" ? "image/*" : "audio/*"} onChange={(e) => { const f = e.target.files?.[0]; if (f) takeFile(f, mode); e.target.value = ""; }} />
          {phase === "scan" ? (
            <span aria-hidden className="scan-beam pointer-events-none absolute inset-y-0 w-0">
              <span className="absolute inset-y-0 right-0 w-24 bg-gradient-to-r from-transparent to-white/10" />
              <span className="absolute inset-y-0 right-0 w-px bg-white" />
            </span>
          ) : null}
        </div>
        <div className="mt-4 flex items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {samples.map((s) => (
              <button key={s.id} type="button" onClick={() => load(s)} className={cn("flex items-center gap-1.5 rounded-full border bg-[#090b11] px-3 py-1.5 text-[12.5px] transition-colors hover:text-ink", sample === s.id ? "border-white/40 text-ink" : "border-hairline-2 text-ink-2")}>
                <ModalityIcon strand={s.strand} />{s.chip}
              </button>
            ))}
          </div>
          {typed ? <button type="button" disabled={!text.trim() || phase !== "idle"} onClick={() => run(() => read(fileName ? `${text}\n${fileName}` : text, mode))} className="btn btn-gold">Assimilate</button> : null}
        </div>
      </section>

      <section aria-label="Assimilation inspector" aria-live="polite" className="relative min-h-0 overflow-y-auto border-l border-hairline bg-[#0b0d14] px-8 py-7">
        <AnimatePresence mode="wait">
          {!result || !color ? (
            <motion.div key="empty" exit={{ opacity: 0 }} className="flex h-full flex-col items-center justify-center text-center">
              <Aperture open={phase === "scan" ? 0.1 : 0.6} className="w-[120px]" />
              <p className="mt-10 text-[17px] font-medium text-ink">{phase === "scan" ? "Reading" : "Nothing in the aperture yet"}</p>
              <p className="mt-1 max-w-[38ch] text-ink-2">{phase === "scan" ? (useModel && local.writer ? `${local.writer} is reading it on this computer.` : "Looking for concepts, links and open questions.") : "Write, paste or drop something of your own, or load a sample."}</p>
            </motion.div>
          ) : (
            <motion.div key={result.strand.title} exit={{ opacity: 0 }} className="flex min-h-full flex-col">
              <motion.div {...rise(0)}>
                <p className="flex items-center gap-2 text-[13px] text-ink-2"><ModalityIcon strand={result.strand} />{color.label}, {result.strand.source}</p>
                <h2 className="mt-1.5 text-[22px] leading-snug font-semibold text-ink">{result.strand.title}</h2>
                <p className="mt-2 max-w-[64ch] text-ink-2">{result.strand.summary}</p>
              </motion.div>
              <motion.div {...rise(1)} className="mt-6">
                <h3 className="head text-[14px]">Concepts</h3>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {result.strand.entities.map((e) => <span key={e} className="rounded-full px-3 py-1 text-[13px] text-ink" style={{ background: `${color.color}1f`, boxShadow: `inset 0 0 0 1px ${color.color}55` }}>{e}</span>)}
                </div>
              </motion.div>
              <motion.div {...rise(2)} className="mt-6">
                <h3 className="head text-[14px]">Proposed links</h3>
                {result.edges.length ? <div className="mt-1.5"><EdgeFan data={result} onType={(i) => setResult({ ...result, edges: result.edges.map((x, k) => (k === i ? { ...x, type: TYPES[(TYPES.indexOf(x.type) + 1) % TYPES.length] } : x)) })} /></div> : <p className="mt-2 text-[13px] text-ink-2">Nothing close yet. It is kept, and can link to later captures.</p>}
              </motion.div>
              <motion.div {...rise(4)} className="mt-5">
                <h3 className="head text-[14px]">Open questions it raises</h3>
                <ul className="mt-2 space-y-1.5">{result.strand.openQuestions.map((q) => <li key={q} className="text-[14px] text-ink">{q}</li>)}</ul>
              </motion.div>
              <motion.div {...rise(5)} className="mt-auto flex items-center justify-between gap-4 pt-7">
                <p className="meta">{result.by} | {result.ms}ms | {result.edges.length} links</p>
                {saved ? <button type="button" onClick={() => nav(`/memory?strand=${saved}`)} className="btn btn-ghost">See {saved} in the graph <ArrowRight className="size-3.5" /></button>
                  : <button type="button" onClick={weave} className="btn btn-gold">Add to graph</button>}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>
    </div>
  );
}
