import { useCallback, useMemo, useState } from "react";
import { MODALITY } from "@/data/mockData";
import type { Strand } from "@/data/types";
import { useSize } from "@/lib/hooks";
import { cn } from "@/lib/utils";
import { Aperture } from "@/strands/Aperture";
import { Strands } from "@/strands/Strands";
import { flow, toSvgPath, type Pt, type Strand2D } from "@/strands/geometry";

interface Props {
  sources: Strand[];
  /** Vertical space per source, in px. */
  row: number;
  /** Width of the label column. */
  labels: number;
  ring: number;
  /** Ring centre as a share of the space between labels and the right edge. */
  ringAt?: number;
  /** Two-line labels and offshoots, for the large version. */
  detailed?: boolean;
  /** When given, sources outside it are dimmed. */
  lit?: string[];
  /** Hide the outgoing line when nothing sits on the right. */
  output?: boolean;
  onPick?: (id: string) => void;
  className?: string;
}

/** Sources on the left, one ring, one line out to whatever sits on the right. */
export function Converge({ sources, row, labels, ring, ringAt = 0.68, detailed, lit, output = true, onPick, className }: Props) {
  const [ref, { w }] = useSize<HTMLDivElement>();
  const [hover, setHover] = useState<string | null>(null);
  const H = sources.length * row;
  const cx = labels + (w - labels) * ringAt, cy = H / 2;
  const path = useCallback((i: number, W: number): Pt[] => {
    const x = labels + (W - labels) * ringAt;
    return flow({ x: labels + 8, y: (i + 0.5) * row }, { x, y: (sources.length * row) / 2 });
  }, [labels, ringAt, row, sources.length]);
  const build = useCallback((W: number): Strand2D[] => {
    const x = labels + (W - labels) * ringAt, y = (sources.length * row) / 2;
    return [
      { id: "out", color: "#F5C451", solid: true, width: 1.5, points: [{ x, y }, { x: (x + W) / 2, y }, { x: W, y }] },
      ...sources.map((s, i): Strand2D => ({
        id: s.id, color: MODALITY[s.modality].color, points: path(i, W),
        offshoots: detailed ? [[0.2 + (i % 3) * 0.06, i < sources.length / 2 ? -1 : 1]] : undefined,
      })),
    ];
  }, [sources, path, labels, ringAt, row, detailed]);
  const levels = useMemo(() => Object.fromEntries([["out", output ? 1 : 0], ...sources.map((s) => [s.id, hover === s.id ? 1.5 : hover ? 0.2 : !lit || lit.includes(s.id) ? 1 : 0.14])]), [hover, sources, lit, output]);

  return (
    <div ref={ref} className={cn("relative", className)} style={{ height: H }}>
      <Strands build={build} levels={levels} />
      {w > 0 ? (
        <>
          <svg className="absolute inset-0 h-full w-full" aria-hidden>
            {sources.map((s, i) => (
              <path key={s.id} d={toSvgPath(path(i, w))} fill="none" stroke="transparent" strokeWidth={Math.min(26, row * 0.6)} style={{ pointerEvents: "stroke" }} onMouseEnter={() => setHover(s.id)} onMouseLeave={() => setHover(null)} />
            ))}
          </svg>
          <div className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2" style={{ left: cx, top: cy, width: ring }}><Aperture open={hover ? 0.3 : 0.55} /></div>
        </>
      ) : null}
      {sources.map((s, i) => (
        <button key={s.id} type="button" title={s.title} onClick={() => onPick?.(s.id)} onMouseEnter={() => setHover(s.id)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(s.id)} onBlur={() => setHover(null)}
          className={cn("absolute left-0 flex flex-col justify-center text-left transition-opacity duration-300", (hover ? hover !== s.id : lit && !lit.includes(s.id)) && "opacity-40", !onPick && "!cursor-default")} style={{ top: i * row, height: row, width: labels - 8 }}>
          <span className="w-full truncate text-[13px] leading-snug text-ink">{s.short}</span>
          {detailed ? <span className="text-[12px] leading-snug" style={{ color: MODALITY[s.modality].color }}>{MODALITY[s.modality].label}</span> : null}
        </button>
      ))}
    </div>
  );
}
