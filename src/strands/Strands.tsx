import { useEffect, useImperativeHandle, useMemo, useRef, useState, type Ref } from "react";
import { cn } from "@/lib/utils";
import { offshootPath, toSvgPath, type Strand2D } from "./geometry";

export interface StrandsHandle {
  /** Re-run build() now, for example while the DOM it measures is moving. */
  rebuild: () => void;
}

interface Props {
  /** Must be memoised: a new identity recomputes the lines. */
  build: (w: number, h: number) => Strand2D[];
  /** Emphasis per id. 1 is normal, below dims, above 1.2 highlights. */
  levels?: Record<string, number>;
  className?: string;
  ref?: Ref<StrandsHandle>;
}

const tint = (hex: string, k: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${[n >> 16, (n >> 8) & 255, n & 255].map((c) => Math.round(c + (255 - c) * k)).join(",")})`;
};

function Line({ s, level, i }: { s: Strand2D; level: number; i: number }) {
  const d = useMemo(() => toSvgPath(s.points), [s.points]);
  const hot = level > 1.2;
  return (
    <g style={{ opacity: Math.min(1, level), transition: "opacity .3s" }}>
      {s.offshoots?.map(([at, side], k) => <path key={k} d={offshootPath(s.points, at, side)} stroke={s.color} strokeWidth={1} opacity={0.32} />)}
      <path d={d} stroke={s.color} strokeWidth={hot ? 7 : 5} opacity={hot ? 0.24 : 0.13} />
      <path d={d} stroke={tint(s.color, 0.45)} strokeWidth={(s.width ?? 1.25) + (hot ? 0.4 : 0)} className={s.solid ? undefined : "strand-flow"} style={{ animationDelay: `${-((i * 3.7) % 16)}s` }} />
    </g>
  );
}

export function Strands({ build, levels, className, ref }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const latest = useRef(build);
  latest.current = build;
  const [lines, setLines] = useState<Strand2D[]>([]);
  const rebuild = () => {
    const el = wrap.current;
    if (el?.clientWidth) setLines(latest.current(el.clientWidth, el.clientHeight));
  };
  useImperativeHandle(ref, () => ({ rebuild }));
  useEffect(() => {
    const ro = new ResizeObserver(rebuild);
    ro.observe(wrap.current!);
    return () => ro.disconnect();
  }, []);
  useEffect(rebuild, [build]);
  return (
    <div ref={wrap} aria-hidden className={cn("pointer-events-none absolute inset-0", className)}>
      <svg className="absolute inset-0 h-full w-full" fill="none" strokeLinecap="round">
        {lines.map((s, i) => <Line key={s.id} s={s} i={i} level={levels?.[s.id] ?? 1} />)}
      </svg>
    </div>
  );
}
