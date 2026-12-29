import { useEffect, useRef, useState, type RefObject } from "react";
import { MODALITY } from "@/data/mockData";
import type { LoomOverview } from "@/lib/looms";
import { sample, type Pt } from "./geometry";

/** Threads on the whole page. Beyond this it reads as noise, and costs battery. */
const MOST = 48;
/** Space between threads as they enter a loom. LoomCloth starts from the same spacing. */
export const BUNDLE = 4;
const KINDS = Object.values(MODALITY).map((m) => m.color);

interface Drawn { strand: number | null; color: string; base: Pt[]; normal: Pt[]; loose: boolean; seed: number; level: number; sway: number; free: number }

const span = (points: Pt[]) => points.slice(1).reduce((sum, p, i) => sum + Math.hypot(p.x - points[i].x, p.y - points[i].y), 0);

/** The curve through a few points, as many small steps. */
const curve = (points: Pt[]) => sample(points, Math.round(span(points) / 12));

/** Straight down from one point, then across into a loom from above. */
function descend({ x, y }: Pt, to: Pt): Pt[] {
  const bend = to.y - 66, steps = Math.max(1, Math.round((bend - y) / 12));
  const drop = Array.from({ length: steps }, (_, i) => ({ x, y: y + ((bend - y) * (i + 1)) / steps }));
  const across = Array.from({ length: 40 }, (_, i) => {
    const t = (i + 1) / 40, u = 1 - t;
    return { x: x * (u ** 3 + 3 * u * u * t) + to.x * (3 * u * t * t + t ** 3), y: bend * u ** 3 + 3 * (to.y - 18) * u * u * t + 3 * (to.y - 48) * u * t * t + to.y * t ** 3 };
  });
  return [...drop, ...across];
}

function thread(base: Pt[], color: string, seed: number, strand: number | null): Drawn {
  const steps = base.length - 1;
  const normal = base.map((_, i) => {
    const a = base[Math.max(0, i - 1)], b = base[Math.min(steps, i + 1)], l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    return { x: -(b.y - a.y) / l, y: (b.x - a.x) / l };
  });
  return { strand, color, base, normal, seed, loose: strand === null, level: 1, sway: 1, free: 1 };
}

/** Where each strand runs: in from the right, across the page, and down into every loom that holds it. */
function route(looms: LoomOverview[], page: HTMLElement): Drawn[] {
  const W = page.clientWidth;
  if (!looms.length) {
    // Nothing woven yet: loose threads drift beside the message.
    return Array.from({ length: 9 }, (_, i) => {
      const y = 90 + i * 42;
      return thread(curve([{ x: W + 40, y: y - 30 }, { x: W * 0.85, y: y + 40 }, { x: W * 0.7, y: y - 20 }, { x: W * (0.52 + (i % 3) * 0.05), y: y + 30 }]), KINDS[i % KINDS.length], i * 1.7, null);
    });
  }
  const ends = looms.flatMap((loom) => {
    const card = page.querySelector<HTMLElement>(`[data-loom="${loom.id}"]`);
    if (!card) return [];
    const shown = loom.threads.slice(0, Math.max(3, Math.floor(MOST / looms.length)));
    // LoomCloth spreads the full set, so each thread keeps its place in it.
    return shown.map((t, i) => ({ ...t, x: card.offsetLeft + card.offsetWidth / 2 + (i - (loom.threads.length - 1) / 2) * BUNDLE, y: card.offsetTop, gutter: card.offsetLeft + card.offsetWidth + 3 + (i * 14) / shown.length }));
  });
  // Threads bound for the right start highest, so those for the left pass beneath the heading.
  const reach = new Map<number, number[]>();
  ends.forEach((e) => reach.set(e.strand_id, [...(reach.get(e.strand_id) ?? []), e.x]));
  const mean = (id: number) => reach.get(id)!.reduce((a, b) => a + b, 0) / reach.get(id)!.length;
  const order = [...reach.keys()].sort((a, b) => mean(b) - mean(a));
  const first = Math.min(...ends.map((e) => e.y));
  return ends.map((e): Drawn => {
    const rank = order.indexOf(e.strand_id) / Math.max(1, order.length - 1);
    // Looms in lower rows are reached down the gap beside their column, never through another loom.
    const below = e.y > first, x = below ? e.gutter : e.x;
    const start = 24 + rank * (first - 100), far = W + 40 - x;
    const turn = Math.min(130, far * 0.4), low = Math.min(start + 34, first - 52);
    const drop = first - start;
    const bend = far < 420
      ? [{ x: x + far * 0.5, y: start + drop * 0.3 }, { x: x + far * 0.12, y: start + drop * 0.72 }]
      : [{ x: x + far * 0.62, y: start + 14 }, { x: x + turn, y: low }, { x: x + turn * 0.12, y: first - 26 }];
    const arrival = curve([{ x: W + 40, y: start }, ...bend, { x, y: first + 8 }]);
    const path = below ? [...arrival, ...descend({ x, y: first + 8 }, e)] : arrival;
    const drawn = thread(path, MODALITY[e.kind].color, e.strand_id * 2.4, e.strand_id);
    // A short run has no room for a long run's waves.
    return { ...drawn, sway: Math.min(1, far / 620), free: arrival.length / path.length };
  });
}

/** The moving background of the home page. Draws behind the cards and follows the page as it scrolls. */
export function LoomThreads({ looms, page, lit }: { looms: LoomOverview[]; page: RefObject<HTMLElement | null>; lit: number | null }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const hovered = useRef(lit);
  hovered.current = lit;
  // Kept across refreshes, so a new loom doesn't redraw every thread from the start.
  const [began] = useState(() => performance.now());

  useEffect(() => {
    const el = canvas.current!, content = page.current!, scroller = content.parentElement!, ctx = el.getContext("2d")!;
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    let threads: Drawn[] = [], frame = 0, last = 0, scrolled = -1, dirty = true;

    const measure = () => {
      const ratio = Math.min(1.5, devicePixelRatio);
      el.width = el.clientWidth * ratio;
      el.height = el.clientHeight * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      threads = route(looms, content);
      dirty = true;
    };

    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      const moved = scroller.scrollTop !== scrolled;
      const held = looms.find((l) => l.id === hovered.current)?.threads.map((t) => t.strand_id);
      const settling = threads.some((t) => Math.abs(t.level - (!held ? 1 : held.includes(t.strand!) ? 1.6 : 0.22)) > 0.01);
      if (still.matches ? !moved && !dirty && !settling : !moved && !dirty && now - last < 30) return;
      last = now; dirty = false; scrolled = scroller.scrollTop;
      const t = still.matches ? 0 : (now - began) / 1000;
      const shown = still.matches ? 1 : 1 - (1 - Math.min(1, t / 1.6)) ** 3;
      ctx.clearRect(0, 0, el.clientWidth, el.clientHeight);
      ctx.save();
      ctx.translate(0, -scrolled);
      ctx.lineCap = ctx.lineJoin = "round";
      for (const s of threads) {
        const goal = !held ? 1 : held.includes(s.strand!) ? 1.6 : 0.22;
        s.level += (goal - s.level) * (still.matches ? 1 : 0.18);
        const steps = s.base.length - 1, bottom = scrolled + el.clientHeight + 40;
        // Skip whatever is above or below the screen. Paths only ever lead down.
        let from = 0, count = Math.ceil(shown * steps);
        while (from < count && s.base[from].y < scrolled - 60) from++;
        while (count > from && s.base[count].y > bottom) count--;
        if (from === count) continue;
        ctx.beginPath();
        for (let i = from; i <= count; i++) {
          const u = i / steps;
          // Free at the far end, held still where it enters the loom.
          const slack = s.loose ? 1 : Math.max(0, Math.min(1, (1 - u / s.free) * 1.9)) ** 1.5;
          const sway = s.sway * slack * (15 * Math.sin(u * 5.5 + t * 0.55 + s.seed) + 7 * Math.sin(u * 12 - t * 0.8 + s.seed * 2));
          const x = s.base[i].x + s.normal[i].x * sway, y = s.base[i].y + s.normal[i].y * sway;
          if (i > from) ctx.lineTo(x, y); else ctx.moveTo(x, y);
        }
        ctx.strokeStyle = s.color;
        // The glow is the costly part, so only the threads of the loom you point at get it.
        if (s.level > 1.05) {
          ctx.setLineDash([]);
          ctx.globalAlpha = Math.min(0.26, 0.4 * (s.level - 1));
          ctx.lineWidth = 6;
          ctx.stroke();
        }
        ctx.globalAlpha = Math.min(1, 0.7 * s.level);
        ctx.lineWidth = 1.25;
        // The same broken line as the landing page, always travelling towards the loom.
        ctx.setLineDash([58, 7, 104, 7, 147, 7]);
        ctx.lineDashOffset = -t * 26 - s.seed * 40 + from * 12;
        ctx.stroke();
      }
      ctx.restore();
    };

    const sizes = new ResizeObserver(measure);
    sizes.observe(el);
    sizes.observe(content);
    measure();
    frame = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(frame); sizes.disconnect(); };
  }, [looms, page, began]);

  return <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />;
}
