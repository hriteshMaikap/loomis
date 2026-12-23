import { useCallback, useMemo, useState, type KeyboardEvent, type ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { motion } from "motion/react";
import { Link } from "react-router";
import { Converge } from "@/components/Converge";
import { CiteContext, Cited, Mark, ModalityIcon, glow } from "@/components/strand";
import { MODALITIES, MODALITY, cognitiveStates, edges, strands } from "@/data/mockData";
import type { Strand } from "@/data/types";
import { cn } from "@/lib/utils";
import { Aperture } from "@/strands/Aperture";
import { Strands } from "@/strands/Strands";
import { flow, type Strand2D } from "@/strands/geometry";

const byId = (id: string) => strands.find((s) => s.id === id)!;
const CE = cognitiveStates["context-engine"];
const HERO = ["S-03", "S-06", "S-09", "S-12", "S-15", "S-05"].map(byId);
const DOC = CE.projections.architecture;

function Citing({ children }: { children: ReactNode }) {
  const [hovered, setHovered] = useState<string | null>(null);
  return <CiteContext value={{ hovered, setHovered, lookup: byId }}>{children}</CiteContext>;
}

/* ---------- Pipeline ---------- */

const STAGES = [
  { label: "Capture", blurb: "Save a paper, a thread or a voice memo exactly as you found it. No folders, no tags." },
  { label: "Assimilate", blurb: "A small model pulls out concepts, open questions, and typed links to what you already know." },
  { label: "State", blurb: "Your goal, constraints and open questions become the lens everything is judged through." },
  { label: "Select", blurb: "The aperture admits what serves the goal. The rest dims, but stays in reach." },
  { label: "Project", blurb: "What was selected is woven into one structured, cited piece of work." },
];

const Hl = ({ m, children }: { m: Strand["modality"]; children: ReactNode }) => (
  <mark className="rounded-sm px-1 text-ink" style={{ background: `${MODALITY[m].color}2b`, boxShadow: `inset 0 -1.5px ${MODALITY[m].color}` }}>{children}</mark>
);

function StagePreview({ i }: { i: number }) {
  const paper = byId("S-03"), thread = byId("S-12"), memo = byId("S-16");
  if (i === 0)
    return (
      <ul className="grid grid-cols-3 gap-8">
        {[
          { s: paper, t: "“…performance significantly degrades when models must access relevant information in the middle of long contexts.”" },
          { s: thread, t: "4/ your agent isn't dumb. it remembers everything with equal weight, forever. let memories fade unless used." },
          { s: memo, t: "“What if it isn't search at all… the thing narrows, like a camera.”" },
        ].map((x) => (
          <li key={x.s.id}>
            <span className="flex items-center gap-2 text-[13px] text-ink-2"><ModalityIcon strand={x.s} />{x.s.source}</span>
            <p className="mt-1 text-[15px] text-ink">{x.t}</p>
          </li>
        ))}
      </ul>
    );
  if (i === 1)
    return (
      <div className="grid grid-cols-2 items-center gap-12">
        <p className="text-[17px] leading-[1.9] text-ink-2">
          “…<Hl m="paper">performance</Hl> significantly degrades when models must access relevant information in the <Hl m="paper">middle</Hl> of <Hl m="paper">long contexts</Hl>.”
          <span className="mt-4 block text-[13px]">Open question: <span className="text-ink">{paper.openQuestions[0]}</span></span>
        </p>
        <ul className="space-y-4">
          {edges.filter((e) => e.from === "S-03").concat({ from: "S-03", to: "S-13", type: "extends" }).map((e, k) => (
            <motion.li key={e.to} initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: 0.1 + k * 0.1 }} className="flex items-center gap-3">
              <span className="meta w-20 text-right">{e.type}</span>
              <span className="strand-bar h-px w-12" style={glow("paper")} />
              <ModalityIcon strand={byId(e.to)} /><span className="text-[14px] text-ink">{byId(e.to).short}</span>
            </motion.li>
          ))}
        </ul>
      </div>
    );
  if (i === 2)
    return (
      <div className="flex items-center gap-12">
          <Aperture open={0.55} className="w-[110px] shrink-0" />
          <div>
          <p className="head text-[14px] text-gold">{CE.label}</p>
          <p className="mt-2 text-[22px] leading-snug font-semibold text-ink">{CE.goal}</p>
          <ul className="mt-4 space-y-1 text-[14px] text-ink-2">{CE.constraints.map((c) => <li key={c}>{c}</li>)}</ul>
          <p className="mt-4 text-[14px] text-ink-2">Still open: <span className="text-ink">{byId("S-06").openQuestions[0]}</span></p>
          </div>
      </div>
    );
  if (i === 3)
    return (
        <div className="grid grid-cols-4 gap-x-8 gap-y-3">
          {strands.map((s, k) => {
            const lit = CE.activatedStrandIds.includes(s.id);
            return (
              <motion.div key={s.id} initial={{ opacity: 1 }} whileInView={{ opacity: lit ? 1 : 0.38 }} viewport={{ once: true, amount: 1 }} transition={{ delay: 0.3 + k * 0.03 }} className="flex items-center gap-3 text-[13px]">
                <span className={cn("h-[2px] w-4 shrink-0 rounded-full", lit ? "strand-bar" : "bg-slate-500")} style={glow(s.modality)} />
                <span className="truncate text-ink">{s.short}</span>
                <span className="meta ml-auto">{lit ? `${s.wovenTokens} tok` : "pruned"}</span>
              </motion.div>
            );
          })}
        </div>
    );
  return (
    <Citing>
      <article className="grid grid-cols-2 gap-x-10">
        <h4 className="col-span-2 text-[22px] font-semibold text-ink">{DOC.title}</h4>
        {[DOC.sections[0], DOC.sections[1]].map((sec) => (
          <div key={sec.heading} className="mt-4">
            <h5 className="text-[14px] font-semibold text-gold">{sec.heading}</h5>
            <p className="mt-1 text-[15px] leading-[1.75] text-ink">{sec.sentences.slice(0, 2).map((t) => <span key={t}><Cited text={t} /> </span>)}</p>
          </div>
        ))}
      </article>
    </Citing>
  );
}

/** Heading on the left, its one-line intro on the right, then the content across the full width. */
function Section({ id, title, intro, children }: { id: string; title: string; intro: string; children: ReactNode }) {
  return (
    <section id={id} className="mx-auto max-w-[1280px] scroll-mt-4 px-8 pt-24">
      <div className="flex items-end justify-between gap-10">
        <h2 className="head text-[34px] !tracking-[-0.03em]">{title}</h2>
        <p className="max-w-[48ch] text-[15.5px] text-ink-2">{intro}</p>
      </div>
      {children}
    </section>
  );
}

function Pipeline() {
  const [i, setI] = useState(0);
  const onKey = (e: KeyboardEvent) => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const next = (i + d + STAGES.length) % STAGES.length;
    setI(next);
    document.getElementById(`stage-${next}`)?.focus();
  };
  return (
    <Section id="pipeline" title="How it works" intro="Follow a few saved items through five steps, from raw capture to cited work.">
      <div role="tablist" aria-label="Pipeline stage" onKeyDown={onKey} className="mt-10 grid grid-cols-5 gap-3">
        {STAGES.map((s, k) => (
          <button key={s.label} id={`stage-${k}`} role="tab" type="button" aria-selected={i === k} aria-controls="stage-panel" tabIndex={i === k ? 0 : -1} onClick={() => setI(k)}
            className={cn("flex flex-col justify-start border-t-2 pt-3 pr-3 text-left transition-colors", i === k ? "border-gold" : "border-hairline-2 hover:border-slate-500")}>
            <span className={cn("block text-[17px] font-semibold", i === k ? "text-ink" : "text-ink-2")}><span className="mr-2 text-gold tabular-nums">{k + 1}</span>{s.label}</span>
            <span className="mt-1 block text-[13.5px] leading-snug text-ink-3">{s.blurb}</span>
          </button>
        ))}
      </div>
      <div id="stage-panel" role="tabpanel" aria-labelledby={`stage-${i}`} className="panel mt-6 flex min-h-[260px] flex-col justify-center p-8">
        <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.18 }}>
          <StagePreview i={i} />
        </motion.div>
      </div>
    </Section>
  );
}

/* ---------- Thesis ---------- */

function Thesis() {
  const minis: [number, number, number][] = [[10, 50, 1], [90, 24, 4], [78, 92, 0], [180, 62, 2], [270, 28, 3], [282, 96, 1], [380, 58, 0]];
  const links = [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4], [3, 5], [4, 6], [5, 6]];
  const items: { title: string; body: string; figure: ReactNode }[] = [
    {
      title: "Minimal context selection", body: "Sixteen sources hold 128,000 tokens. The woven context is the gold sliver, drawn to scale.",
      figure: (
        <>
          <div className="flex h-7 items-stretch gap-[2px]"><span className="w-[0.97%] bg-gold" /><span className="flex-1 rounded-r bg-slate-500/20" /></div>
          <div className="mt-2 flex justify-between"><span className="meta !text-ink">1,240 tokens woven</span><span className="meta">128k raw</span></div>
        </>
      ),
    },
    {
      title: "Specialised SLM routing", body: "Small models read, walk and prune. The frontier model is called once, to write.",
      figure: (
        <>
          <div className="flex h-7 gap-[2px]"><span className="w-[84%] rounded-l bg-sky-300/60" /><span className="flex-1 rounded-r bg-gold" /></div>
          <div className="mt-2 flex justify-between"><span className="meta">84% small models</span><span className="meta">16% frontier</span></div>
        </>
      ),
    },
    {
      title: "Living knowledge graph", body: "Strands support, contradict or extend each other. Unused ones fade, cited ones recover.",
      figure: (
        <svg viewBox="0 0 390 116" className="w-full max-w-[420px]" aria-hidden>
          {links.map(([a, b], k) => {
            const [x1, y1, m] = minis[a], [x2, y2] = minis[b];
            return <path key={k} d={`M${x1} ${y1}Q${(x1 + x2) / 2} ${(y1 + y2) / 2 - 16} ${x2} ${y2}`} fill="none" stroke={MODALITY[MODALITIES[m]].color} opacity=".8" />;
          })}
          {minis.map(([x, y, m], k) => <circle key={k} cx={x} cy={y} r="4" fill={MODALITY[MODALITIES[m]].color} />)}
        </svg>
      ),
    },
    {
      title: "Multimodal strands", body: "A whiteboard photo and a voice memo carry the same structure as a paper, so they can meet in one argument.",
      figure: (
        <div className="space-y-2.5">
          {MODALITIES.map((m) => (
            <div key={m} className="flex items-center gap-4 text-[13.5px]">
              <span className="w-14 text-ink">{MODALITY[m].plural}</span><span className="strand-bar h-px w-16" style={glow(m)} />
              <span className="min-w-0 flex-1 truncate text-ink-2">{strands.filter((s) => s.modality === m).map((s) => s.short).join(", ")}</span>
            </div>
          ))}
        </div>
      ),
    },
  ];
  return (
    <Section id="architecture" title="Technical thesis" intro="Most tools send the model everything that looks similar. loomis sends only what your current goal needs.">
      <div className="mt-10 grid grid-cols-2 gap-x-12">
        {items.map((x) => (
          <div key={x.title} className="border-t border-hairline-2 py-8">
            <h3 className="head text-[22px]">{x.title}</h3>
            <p className="mt-1.5 max-w-[60ch] text-[16px] text-ink-2">{x.body}</p>
            <div className="mt-7">{x.figure}</div>
          </div>
        ))}
      </div>
    </Section>
  );
}

/* ---------- Mode demo ---------- */

const DEMO = ["S-01", "S-02", "S-03", "S-05", "S-09", "S-15"].map(byId);
const MODES = {
  Learning: { lit: ["S-01", "S-02", "S-03"], goal: "Understand how retrieval works", note: "The papers light up. Your build notes step back." },
  Building: { lit: ["S-03", "S-05", "S-09", "S-15"], goal: "Ship a context engine this week", note: "Your notes, the budget article and the whiteboard light up. Only one paper stays." },
};
type Mode = keyof typeof MODES;

function ModeDemo() {
  const [mode, setMode] = useState<Mode>("Learning");
  return (
    <Section id="demo" title="Same memory, different goal" intro="Switch what you are doing and watch which strands reach the ring.">
      <div className="mt-8 flex items-center gap-6">
        <div role="group" aria-label="Mode" className="inline-flex shrink-0 rounded-lg border border-hairline-2 p-1">
          {(Object.keys(MODES) as Mode[]).map((m) => (
            <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)} className={cn("relative rounded-md px-5 py-2 text-[14px] font-semibold transition-colors", mode === m ? "text-[#171003]" : "text-ink-2 hover:text-ink")}>
              {mode === m ? <motion.span layoutId="mode" className="absolute inset-0 rounded-md bg-gold" transition={{ duration: 0.2 }} /> : null}
              <span className="relative">{m}</span>
            </button>
          ))}
        </div>
        <p className="text-[15px] text-ink-2"><span className="mr-2 text-[18px] font-semibold text-ink">{MODES[mode].goal}.</span>{MODES[mode].note}</p>
      </div>
      <Both lit={MODES[mode].lit} />
    </Section>
  );
}

const ROW = 80, SIDE = 200;

/** Three sources on each side, all running into one ring in the middle. */
function Both({ lit }: { lit: string[] }) {
  const build = useCallback((w: number, h: number): Strand2D[] => DEMO.map((s, i) => ({
    id: s.id, color: MODALITY[s.modality].color,
    points: flow({ x: i < 3 ? SIDE : w - SIDE, y: ((i % 3) + 0.5) * ROW }, { x: w / 2, y: h / 2 }),
  })), []);
  const levels = useMemo(() => Object.fromEntries(DEMO.map((s) => [s.id, lit.includes(s.id) ? 1 : 0.14])), [lit]);
  return (
    <div className="relative mt-6" style={{ height: ROW * 3 }}>
      <Strands build={build} levels={levels} />
      <Aperture open={0.55} className="absolute top-1/2 left-1/2 w-[110px] -translate-x-1/2 -translate-y-1/2" />
      {DEMO.map((s, i) => (
        <div key={s.id} className={cn("panel absolute flex flex-col justify-center px-4 transition-opacity duration-300", i < 3 ? "left-0" : "right-0", !lit.includes(s.id) && "opacity-40")} style={{ top: (i % 3) * ROW + 10, height: ROW - 20, width: SIDE - 8 }}>
          <span className="truncate text-[13.5px] text-ink">{s.short}</span>
          <span className="text-[12px]" style={{ color: MODALITY[s.modality].color }}>{MODALITY[s.modality].label}</span>
        </div>
      ))}
    </div>
  );
}

export default function Landing() {
  return (
    <div className="overflow-x-clip">
      <header className="border-b border-hairline">
        <div className="mx-auto flex h-[72px] max-w-[1280px] items-center gap-8 px-8">
          <Link to="/" className="flex items-center gap-2.5"><Mark /><span className="text-[18px] font-semibold tracking-tight">loomis</span></Link>
          <nav aria-label="Page" className="ml-auto flex gap-8 text-[14px] text-ink-2">
            <a href="#pipeline" className="hover:text-ink">Pipeline</a>
            <a href="#architecture" className="hover:text-ink">Architecture</a>
            <a href="#demo" className="hover:text-ink">Demo</a>
          </nav>
          <Link to="/loom" className="btn btn-gold">Launch workspace</Link>
        </div>
      </header>
      <main>
        {/* The hero is the only side-by-side section on the page. */}
        <section className="mx-auto grid min-h-[min(780px,calc(100dvh-73px))] max-w-[1280px] grid-cols-[minmax(0,5fr)_minmax(0,7fr)] items-center gap-12 px-8 py-12">
          <div>
            <p className="text-[14px] text-ink-3">State-aware context platform</p>
            <h1 className="mt-5 text-[clamp(52px,5.1vw,74px)] leading-[1.0] font-bold tracking-[-0.045em]">
              {["From", "information", "consumption", "to knowledge", "creation."].map((l) => <span key={l} className="block whitespace-nowrap">{l} </span>)}
            </h1>
            <p className="mt-7 max-w-[44ch] text-[17px] leading-[1.6] text-ink-2">
              loomis reads what you are working on and selects only the notes, bookmarks and research that matter to it, then weaves them into one cited answer.
            </p>
            <div className="mt-8 flex gap-3">
              <Link to="/loom" className="btn btn-gold !h-12 !px-6">Launch workspace <ArrowRight className="size-4" /></Link>
              <a href="#architecture" className="btn btn-ghost !h-12 !px-6">Architecture</a>
            </div>
          </div>
          <div className="flex items-center">
            <Converge sources={HERO} row={58} labels={146} ring={92} ringAt={0.72} detailed className="min-w-0 flex-1" />
            <div className="panel w-[212px] shrink-0 !border-l-gold p-5">
              <p className="text-[12.5px] text-ink-3">Projection</p>
              <p className="mt-2 text-[15px] leading-snug font-semibold text-ink">{DOC.title}</p>
              <p className="mt-2 text-[13px] text-ink-2">Select a small, state-relevant set rather than maximise coverage.</p>
              <p className="meta mt-4">1,240 tokens, 7 sources</p>
            </div>
          </div>
        </section>
        <Pipeline />
        <Thesis />
        <ModeDemo />
      </main>
      <footer className="mx-auto mt-24 max-w-[1280px] px-8 pb-12">
        <div className="flex flex-wrap items-center justify-between gap-6 border-t border-hairline-2 pt-10">
          <p className="head text-[36px] !tracking-[-0.03em]">See what your notes are converging on.</p>
          <Link to="/loom" className="btn btn-gold !h-12 !px-6">Launch workspace <ArrowRight className="size-4" /></Link>
          <p className="w-full text-[13px] text-ink-3">loomis is a prototype. Everything here runs on sample data.</p>
        </div>
      </footer>
    </div>
  );
}
