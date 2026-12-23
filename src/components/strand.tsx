import { createContext, useContext, type CSSProperties, type ReactNode } from "react";
import { FileText, Globe, Image, MessagesSquare, Mic, NotebookPen } from "lucide-react";
import { MODALITY } from "@/data/mockData";
import type { Modality, Strand } from "@/data/types";
import { cn } from "@/lib/utils";

export const glow = (m: Modality) => ({ "--c": MODALITY[m].color }) as CSSProperties;

const ICON = { paper: FileText, note: NotebookPen, article: Globe, social: MessagesSquare, media: Image };
export function ModalityIcon({ strand, className }: { strand: Pick<Strand, "modality" | "source">; className?: string }) {
  const Icon = strand.source.startsWith("Voice") ? Mic : ICON[strand.modality];
  return <Icon className={cn("size-3.5 shrink-0", className)} style={{ color: MODALITY[strand.modality].color }} aria-label={MODALITY[strand.modality].label} />;
}

/** A dot in the colour of its source type. */
export function Spark({ modality, className }: { modality: Modality; className?: string }) {
  return <span aria-hidden className={cn("strand-bar inline-block size-1.5 shrink-0 rounded-full", className)} style={glow(modality)} />;
}

export function StrandId({ id }: { id: string }) {
  return <span className="meta text-ink-3">[{id}]</span>;
}

export function StrandTile({ strand, lit = true, children, className }: { strand: Strand; lit?: boolean; children?: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "relative rounded-r-lg py-2.5 pr-3 pl-4 transition-all duration-500",
        lit ? "bg-[#0b0d14] opacity-100" : "bg-transparent opacity-45",
        className,
      )}
    >
      <span
        aria-hidden
        className={cn("absolute inset-y-1 left-0 w-[2px] rounded-full transition-all duration-500", lit ? "strand-bar" : "bg-[#252836]")}
        style={glow(strand.modality)}
      />
      <div className="flex items-center gap-2">
        <ModalityIcon strand={strand} />
        <StrandId id={strand.id} />
        <span className="meta truncate text-ink-3">{strand.source}</span>
      </div>
      <p className="mt-1 text-[13px] leading-snug font-medium text-ink">{strand.title}</p>
      {children}
    </div>
  );
}

interface CiteCtx {
  hovered: string | null;
  setHovered: (id: string | null) => void;
  onPick?: (id: string) => void;
  /** Ids still lit. Citations outside it are shown as cut. */
  active?: Set<string>;
  lookup: (id: string) => Strand | undefined;
}
export const CiteContext = createContext<CiteCtx | null>(null);

export function Citation({ id }: { id: string }) {
  const ctx = useContext(CiteContext);
  const s = ctx?.lookup(id);
  if (!s) return <StrandId id={id} />;
  const cut = ctx?.active && !ctx.active.has(id);
  const color = MODALITY[s.modality].color;
  return (
    <button
      type="button"
      title={cut ? `${s.title} (pruned)` : s.title}
      onMouseEnter={() => ctx!.setHovered(id)}
      onMouseLeave={() => ctx!.setHovered(null)}
      onFocus={() => ctx!.setHovered(id)}
      onBlur={() => ctx!.setHovered(null)}
      onClick={() => ctx!.onPick?.(id)}
      className={cn(
        "mx-0.5 inline-flex rounded border px-1 align-baseline text-[11px] leading-[1.5] whitespace-nowrap transition-all",
        cut && "line-through opacity-50",
      )}
      style={{
        color,
        borderColor: `${color}${ctx?.hovered === id ? "" : "55"}`,
        background: `${color}${ctx?.hovered === id ? "30" : "12"}`,
        boxShadow: ctx?.hovered === id ? `0 0 14px -2px ${color}` : undefined,
      }}
    >
      {id}
    </button>
  );
}

export const citesIn = (text: string) => [...text.matchAll(/\[(S-\d+)\]/g)].map((m) => m[1]);

export function Cited({ text }: { text: string }) {
  return <>{text.split(/(\[S-\d+\])/).map((p, i) => (/^\[S-\d+\]$/.test(p) ? <Citation key={i} id={p.slice(1, -1)} /> : p))}</>;
}

export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-7", className)} fill="none" strokeLinecap="round" strokeWidth="1.7" aria-hidden>
      <path d="M2 7C10 7 11 16 16 16" stroke="#7DD3FC" />
      <path d="M2 16h13" stroke="#C084FC" />
      <path d="M2 25C10 25 11 16 16 16" stroke="#FB7185" />
      <circle cx="18" cy="16" r="6" stroke="#F59E0B" />
      <path d="M18 16h12" stroke="#FEF3C7" strokeWidth="2.4" />
    </svg>
  );
}
