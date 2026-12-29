import { useEffect, useRef } from "react";
import { MODALITY } from "@/data/mockData";
import type { LoomOverview } from "@/lib/looms";
import { BUNDLE } from "./LoomThreads";

const YARN = 4;

/** Whether the coloured thread lies on top at (end, pick). Real weave structures, one per loom. */
const WEAVES: ((e: number, p: number) => boolean)[] = [
  (e, p) => (e + p) % 4 < 2, // twill
  (e, p) => ((Math.floor(e / 8) % 2 ? -e : e) + p + 800) % 4 < 2, // herringbone
  (e, p) => { const f = (n: number) => Math.abs((n % 12) - 6); return (f(e) + f(p)) % 4 < 2; }, // diamond
  (e, p) => (Math.floor(e / 2) + Math.floor(p / 2)) % 2 === 0, // basket
  (e, p) => (e * 2 + p) % 5 < 3, // satin
];

/** A loom's own cloth: its threads fan out from the top and are woven, one colour band per strand. */
export function LoomCloth({ loom, className }: { loom: LoomOverview; className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  // Weave again only when the cloth itself would change, not on every refresh of the list.
  const cloth = JSON.stringify([loom.id, loom.strand_count, loom.threads]);
  useEffect(() => {
    const el = canvas.current!, ctx = el.getContext("2d")!;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const over = WEAVES[loom.id % WEAVES.length], n = loom.threads.length;
    let frame = 0;

    const paint = (progress: number) => {
      const W = el.clientWidth, H = el.clientHeight, ends = Math.ceil(W / YARN);
      ctx.clearRect(0, 0, W, H);
      if (!n) {
        // An empty loom: one slack thread, waiting.
        ctx.strokeStyle = "rgba(148,163,184,.4)";
        ctx.beginPath(); ctx.moveTo(0, H * 0.55); ctx.bezierCurveTo(W * 0.3, H * 0.85, W * 0.6, H * 0.35, W, H * 0.6); ctx.stroke();
        return;
      }
      // More strands, more cloth.
      const picks = Math.round((Math.min(H * 0.7, 52 + loom.strand_count * 5)) / YARN);
      const woven = Math.floor(picks * progress), edge = H - woven * YARN;
      const strandAt = (e: number) => Math.min(n - 1, Math.floor((e / ends) * n));
      for (let e = 0; e < ends; e++) {
        const i = strandAt(e), x = e * YARN + YARN / 2, from = W / 2 + (i - (n - 1) / 2) * BUNDLE;
        ctx.strokeStyle = MODALITY[loom.threads[i].kind].color;
        ctx.globalAlpha = e % 2 ? 0.2 : 0.5;
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(from, 0); ctx.bezierCurveTo(from, edge * 0.7, x, edge * 0.35, x, edge); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      for (let p = 0; p < woven; p++) {
        const y = H - (p + 1) * YARN;
        for (let e = 0; e < ends; e++) {
          const x = e * YARN;
          if (over(e, p)) {
            ctx.fillStyle = MODALITY[loom.threads[strandAt(e)].kind].color;
            ctx.globalAlpha = 0.76; ctx.fillRect(x + 0.5, y, YARN - 1, YARN);
            ctx.globalAlpha = 0.28; ctx.fillStyle = "#fff"; ctx.fillRect(x + 1.5, y, 1, YARN);
          } else {
            ctx.globalAlpha = 1; ctx.fillStyle = "#1b2133"; ctx.fillRect(x, y + 0.5, YARN, YARN - 1);
            ctx.fillStyle = "#2b3350"; ctx.fillRect(x, y + 1.5, YARN, 1);
          }
        }
      }
      ctx.globalAlpha = 1;
      // The newest row is gold: this is where the next strand goes.
      ctx.fillStyle = "#f5c451"; ctx.fillRect(0, edge - 1.5, W * Math.min(1, progress * 1.1), 1.5);
    };

    const size = () => {
      const ratio = Math.min(2, devicePixelRatio);
      el.width = el.clientWidth * ratio; el.height = el.clientHeight * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    };
    let done = still || !n;
    const began = performance.now() + 700;
    const weave = (now: number) => {
      const t = Math.max(0, Math.min(1, (now - began) / 1100));
      paint(1 - (1 - t) ** 2);
      if (t < 1) frame = requestAnimationFrame(weave); else done = true;
    };
    const sizes = new ResizeObserver(() => { size(); if (done) paint(1); });
    sizes.observe(el);
    size();
    if (done) paint(1); else frame = requestAnimationFrame(weave);
    return () => { cancelAnimationFrame(frame); sizes.disconnect(); };
  }, [cloth]);
  return <canvas ref={canvas} aria-hidden className={className} />;
}
