/** Chooses which strands serve a project: the one place the thesis "select, don't stuff" lives. */
import type { Edge, Project, Strand } from "@/data/types";

const STOP = new Set("about after again also because been before being between both could does each even from have into just like more most much need only other over should some such than that their them then there these they thing this those through very want were what when where which while will with would your https http".split(" "));
export const words = (t: string) => (t.toLowerCase().match(/[a-z][a-z-]{2,}/g) ?? []).filter((w) => !STOP.has(w) && w.length > 3).map((w) => w.replace(/(ing|ies|es|s)$/, ""));

export const strandText = (s: Omit<Strand, "id">) => `${s.title}. ${s.claim} ${s.summary} ${s.entities.join(", ")}`;
export const focusText = (p: Project, question = "") => `${question} ${p.label}. ${p.goal}. ${p.problem} ${p.constraints.join(". ")}`;

const cosine = (a: number[], b: number[]) => {
  let d = 0, x = 0, y = 0;
  for (let i = 0; i < a.length; i++) { d += a[i] * b[i]; x += a[i] * a[i]; y += b[i] * b[i]; }
  return d / (Math.sqrt(x * y) || 1);
};

/** TF-IDF cosine, used when no embedding model is running. */
function lexical(query: string, docs: string[]) {
  const sets = docs.map((d) => words(d));
  const df = new Map<string, number>();
  sets.forEach((ws) => new Set(ws).forEach((w) => df.set(w, (df.get(w) ?? 0) + 1)));
  const vec = (ws: string[]) => {
    const m = new Map<string, number>();
    ws.forEach((w) => m.set(w, (m.get(w) ?? 0) + Math.log(1 + docs.length / (df.get(w) ?? 1))));
    return m;
  };
  const q = vec(words(query));
  const norm = (m: Map<string, number>) => Math.sqrt([...m.values()].reduce((n, v) => n + v * v, 0)) || 1;
  return sets.map((ws) => {
    const d = vec(ws);
    let dot = 0;
    q.forEach((v, w) => (dot += v * (d.get(w) ?? 0)));
    return dot / (norm(q) * norm(d));
  });
}

/** Personalized PageRank over the strand graph, restarting at the seeds. */
function pagerank(ids: string[], edges: Edge[], seed: number[]) {
  const at = new Map(ids.map((id, i) => [id, i]));
  const near: number[][] = ids.map(() => []);
  edges.forEach((e) => {
    const a = at.get(e.from), b = at.get(e.to);
    if (a !== undefined && b !== undefined) { near[a].push(b); near[b].push(a); }
  });
  const total = seed.reduce((n, v) => n + v, 0) || 1;
  const base = seed.map((v) => v / total);
  let rank = base;
  for (let k = 0; k < 20; k++) {
    const next = base.map((v) => v * 0.25);
    rank.forEach((r, i) => near[i].forEach((j) => (next[j] += (0.75 * r) / near[i].length)));
    rank = next;
  }
  return rank;
}

export interface Ranked { id: string; score: number; why: string; match: number; saved: boolean }

export function rankStrands(args: {
  project: Project;
  strands: Strand[];
  edges: Edge[];
  question?: string;
  /** Present when an embedding model is running. */
  vectors?: { query?: number[]; strands: Record<string, number[]> };
}): Ranked[] {
  const { project, strands, edges, question, vectors } = args;
  const saved = strands.map((s) => (project.seeds.includes(s.id) || s.savedFor?.includes(project.id) ? 1 : 0));
  const semantic = !!vectors?.query && strands.every((s) => vectors.strands[s.id]);
  const raw = semantic ? strands.map((s) => cosine(vectors!.query!, vectors!.strands[s.id])) : lexical(focusText(project, question), strands.map(strandText));
  // Absolute scales, so that a goal nothing speaks to matches nothing. For nomic-embed-text, unrelated text
  // scores under about 0.58 and related text over 0.62.
  const match = raw.map((v) => Math.max(0, Math.min(1, semantic ? (v - 0.55) / 0.22 : v / 0.25)));
  const rank = pagerank(strands.map((s) => s.id), edges, match.map((m, i) => m * m + saved[i]));
  const top = Math.max(...rank, 0.001);
  return strands
    .map((s, i) => {
      const linked = rank[i] / top;
      const score = saved[i] * 0.4 + match[i] * 0.35 + linked * 0.15 + (s.strength / 100) * 0.1;
      const neighbour = edges.map((e) => (e.from === s.id ? e.to : e.to === s.id ? e.from : "")).map((id) => strands.find((x) => x.id === id)).find((x) => x && (project.seeds.includes(x.id) || x.savedFor?.includes(project.id)));
      const why = saved[i] ? "Saved for this project" : match[i] > 0.45 ? (semantic ? "Close in meaning to your focus" : "Shares terms with your focus") : neighbour ? `Linked to ${neighbour.short}` : "Loosely related";
      return { id: s.id, score, why, match: match[i], saved: !!saved[i] };
    })
    .sort((a, b) => b.score - a.score);
}

/** The Focused to Exploratory slider sets how many strands get in, and how weak a match may be. */
export function cut(ranked: Ranked[], breadth: number) {
  const size = Math.round(4 + (breadth / 100) * 8);
  // Being well connected is not enough: a strand is either saved for the project or actually about it.
  const needed = 0.45 - (breadth / 100) * 0.3;
  return ranked.filter((r) => r.saved || r.match >= needed).slice(0, size);
}
