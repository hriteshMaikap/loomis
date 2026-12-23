export interface Pt { x: number; y: number }

/** One strand: a single thin line, optionally with faint offshoots. */
export interface Strand2D {
  id: string;
  points: Pt[];
  color: string;
  /** Faint tendrils leaving the line, as [position 0-1, side]. */
  offshoots?: [number, 1 | -1][];
  /** Solid lines carry output. Dashed ones carry sources in motion. */
  solid?: boolean;
  width?: number;
}

/** Catmull-Rom through the control points, resampled to even arc length. */
export function sample(points: Pt[], n: number): Pt[] {
  const dense: Pt[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i], p1 = points[i], p2 = points[i + 1], p3 = points[i + 2] ?? p2;
    for (let k = 0; k < 24; k++) {
      const t = k / 24, t2 = t * t, t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number) =>
        0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (3 * b - a - 3 * c + d) * t3);
      dense.push({ x: f(p0.x, p1.x, p2.x, p3.x), y: f(p0.y, p1.y, p2.y, p3.y) });
    }
  }
  dense.push(points[points.length - 1]);
  const len = [0];
  for (let i = 1; i < dense.length; i++) len.push(len[i - 1] + Math.hypot(dense[i].x - dense[i - 1].x, dense[i].y - dense[i - 1].y));
  const total = len[len.length - 1] || 1;
  const out: Pt[] = [];
  let j = 0;
  for (let i = 0; i <= n; i++) {
    const d = (i / n) * total;
    while (j < len.length - 2 && len[j + 1] < d) j++;
    const f = (d - len[j]) / (len[j + 1] - len[j] || 1);
    out.push({ x: dense[j].x + (dense[j + 1].x - dense[j].x) * f, y: dense[j].y + (dense[j + 1].y - dense[j].y) * f });
  }
  return out;
}

export function toSvgPath(points: Pt[], n = 40) {
  return sample(points, n).map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join("");
}

/** A smooth S from a to b that leaves and arrives horizontally. */
export const flow = (a: Pt, b: Pt): Pt[] =>
  Array.from({ length: 9 }, (_, i) => {
    const u = i / 8, e = u * u * (3 - 2 * u);
    return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * e };
  });

/** The same curve turned on its side: leaves and arrives vertically. */
export const rise = (a: Pt, b: Pt): Pt[] =>
  flow({ x: a.y, y: a.x }, { x: b.y, y: b.x }).map((p) => ({ x: p.y, y: p.x }));

/** An offshoot peels away from the line, then runs parallel to it and stops. */
export function offshootPath(points: Pt[], at: number, side: number, length = 96) {
  const s = sample(points, 60), i = Math.max(1, Math.min(59, Math.round(at * 60)));
  const p = s[i], q = s[i + 1], l = Math.hypot(q.x - p.x, q.y - p.y) || 1;
  const t = { x: (q.x - p.x) / l, y: (q.y - p.y) / l }, n = { x: -t.y * side, y: t.x * side };
  const at2 = (a: number, b: number) => `${(p.x + t.x * a * length + n.x * b * length).toFixed(1)} ${(p.y + t.y * a * length + n.y * b * length).toFixed(1)}`;
  return `M${at2(0, 0)}C${at2(0.45, 0)} ${at2(0.5, 0.26)} ${at2(1, 0.28)}`;
}
