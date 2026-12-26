/** Turns captured text into a strand and proposes links to what is already saved. */
import type { Edge, Modality, Strand } from "@/data/types";
import { embed, generate, type Local } from "./ollama";
import { strandText, words } from "./select";

export interface Extraction {
  strand: Omit<Strand, "id">;
  edges: { to: string; type: Edge["type"]; why: string }[];
  ms: number;
  by: string;
}

export function guessModality(text: string): { modality: Modality; source: string } {
  if (/arxiv|\.pdf\b/i.test(text)) return { modality: "paper", source: "PDF" };
  if (/(^|\/\/)(www\.)?(x|twitter|reddit)\.com/i.test(text)) return { modality: "social", source: "Thread" };
  if (/https?:\/\//i.test(text)) return { modality: "article", source: "Web clip" };
  return { modality: "note", source: "Quick note" };
}

const clip = (t: string, n: number) => (t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t);

function plain(clean: string) {
  const sentences = clean.replace(/https?:\/\/\S+/g, "").split(/\n+|(?<=[.!?])\s+/).map((x) => x.trim()).filter((x) => x.length > 3);
  const count = new Map<string, number>();
  (clean.toLowerCase().match(/[a-z][a-z-]{4,}/g) ?? []).forEach((w) => words(w).length && count.set(w, (count.get(w) ?? 0) + 1));
  return {
    title: clip(sentences[0] ?? clean, 78),
    summary: clip(sentences.slice(0, 3).join(" ") || clean, 260),
    claim: clip(sentences.find((x) => /\b(is|are|should|can|cannot|must|because|need|needs)\b/i.test(x)) ?? sentences[0] ?? clean, 160),
    concepts: [...count].sort((a, b) => b[1] - a[1] || b[0].length - a[0].length).slice(0, 4).map(([w]) => w[0].toUpperCase() + w.slice(1)),
    questions: (clean.match(/[^.!?\n]*\?/g) ?? []).map((q) => q.trim()).slice(0, 2),
  };
}

export async function extract(text: string, library: Strand[], local: Local, force?: { modality: Modality; source: string }): Promise<Extraction> {
  const t0 = performance.now();
  const clean = text.trim();
  const kind = force ?? guessModality(clean);
  let info = plain(clean), by = "Keyword reader";
  if (local.writer) {
    try {
      const got = JSON.parse(await generate(local.writer, `Read this saved item and reply with JSON only, keys: "title" (under 70 characters), "summary" (two sentences), "claim" (the one sentence worth remembering), "concepts" (3 to 5 short noun phrases), "questions" (up to 2 questions it leaves open).\n\nITEM:\n${clean.slice(0, 6000)}`, { format: "json" }));
      const str = (v: unknown, d: string) => (typeof v === "string" && v.trim() ? v.trim() : d);
      const list = (v: unknown, d: string[]) => (Array.isArray(v) && v.every((x) => typeof x === "string") && v.length ? (v as string[]) : d);
      info = { title: clip(str(got.title, info.title), 90), summary: str(got.summary, info.summary), claim: str(got.claim, info.claim), concepts: list(got.concepts, info.concepts).slice(0, 5), questions: list(got.questions, info.questions).slice(0, 2) };
      by = local.writer;
    } catch { /* the keyword reader's result stands */ }
  }
  const tokens = Math.max(24, Math.round(clean.length / 3.8));
  const strand: Omit<Strand, "id"> = {
    title: info.title, short: clip(info.title, 26), ...kind, timestamp: "Just now", summary: info.summary, claim: info.claim,
    entities: info.concepts, openQuestions: info.questions,
    rawTokens: tokens, tokenCount: tokens, wovenTokens: Math.min(tokens, 180), activationScore: 0.75, strength: 100, ageDays: 0, concept: "C-8",
  };

  // Link to the closest existing strands, by meaning when an embedder is running.
  let scored: { s: Strand; n: number }[] = [];
  let why = (_s: Strand) => "Close in meaning";
  if (local.embedder) {
    try {
      const [mine, ...theirs] = await embed(local.embedder, [strand, ...library].map((s) => `search_document: ${strandText(s)}`));
      const dot = (a: number[], b: number[]) => a.reduce((n, v, i) => n + v * b[i], 0) / (Math.hypot(...a) * Math.hypot(...b));
      scored = library.map((s, i) => ({ s, n: dot(mine, theirs[i]) })).filter((x) => x.n > 0.65);
    } catch { /* fall through to shared words */ }
  }
  if (!scored.length) {
    const mine = new Set(words(strandText(strand)));
    const shared = (s: Strand) => [...new Set(words(strandText(s)))].filter((w) => mine.has(w));
    scored = library.map((s) => ({ s, n: shared(s).length })).filter((x) => x.n > 1);
    why = (s) => `Both mention ${shared(s).sort((a, b) => b.length - a.length).slice(0, 2).join(" and ")}`;
  }
  const near = scored.sort((a, b) => b.n - a.n).slice(0, 3).map((x) => x.s);
  if (near[0]) strand.concept = near[0].concept;
  return { strand, edges: near.map((s, i) => ({ to: s.id, type: i === 0 ? "supports" : "extends", why: why(s) })), ms: Math.round(performance.now() - t0), by };
}
