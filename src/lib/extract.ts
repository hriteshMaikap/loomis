import { cognitiveStates, strands } from "@/data/mockData";
import type { Edge, Modality, StateId, Strand } from "@/data/types";

export interface Extraction {
  strand: Omit<Strand, "id">;
  edges: { to: string; type: Edge["type"]; why: string }[];
  ms: number;
}

const STOP = new Set("about after again also another because been before being between both could does each even from have into just like more most much need only other over should some such than that their them then there these they thing this those through very want were what when where which while will with would your https http".split(" "));
const words = (t: string) => (t.toLowerCase().match(/[a-z][a-z-]{3,}/g) ?? []).filter((w) => !STOP.has(w));

export function guessModality(text: string): { modality: Modality; source: string } {
  if (/arxiv|\.pdf\b/i.test(text)) return { modality: "paper", source: "PDF" };
  if (/(^|\/\/)(www\.)?(x|twitter|reddit)\.com/i.test(text)) return { modality: "social", source: "Thread" };
  if (/https?:\/\//i.test(text)) return { modality: "article", source: "Web clip" };
  if (/\.(png|jpe?g|webp|heic)\b/i.test(text)) return { modality: "media", source: "Photo" };
  if (/\.(m4a|mp3|wav|ogg)\b/i.test(text)) return { modality: "media", source: "Voice memo" };
  return { modality: "note", source: "Quick note" };
}

/** Stand-in for the extractor: links by word overlap with the existing library. */
export function extract(text: string, stateId: StateId, force?: { modality: Modality; source: string }): Extraction {
  const clean = text.trim();
  const kind = force ?? guessModality(clean);
  const mine = words(clean);
  const first = clean.split(/\n|(?<=[.!?])\s/)[0].replace(/^https?:\/\/(www\.)?/, "");
  const title = first.length > 78 ? `${first.slice(0, 75).trimEnd()}…` : first;
  const scored = strands
    .map((s) => ({ s, n: words(`${s.title} ${s.summary} ${s.entities.join(" ")}`).filter((w) => mine.includes(w)).length }))
    .sort((a, b) => b.n - a.n);
  const hits = scored.filter((x) => x.n > 0).slice(0, 3);
  const linked = hits.length ? hits.map((x) => x.s) : cognitiveStates[stateId].activatedStrandIds.slice(0, 2).map((id) => strands.find((s) => s.id === id)!);
  const known = [...new Set(linked.flatMap((s) => s.entities))].filter((e) => words(e).some((w) => mine.includes(w)));
  const own = [...new Set(mine)].sort((a, b) => b.length - a.length).slice(0, 4 - Math.min(3, known.length)).map((w) => w[0].toUpperCase() + w.slice(1));
  const tokens = Math.max(24, Math.round(clean.length / 3.8));
  return {
    strand: {
      title, short: title.length > 24 ? `${title.slice(0, 22).trimEnd()}…` : title, ...kind, timestamp: "Just now",
      summary: clean.length > 240 ? `${clean.slice(0, 237)}…` : clean, claim: title.replace(/[.…]+$/, "") + ".",
      entities: [...new Set([...known.slice(0, 3), ...own])],
      openQuestions: [clean.includes("?") ? (clean.match(/[^.!?\n]*\?/)?.[0].trim() ?? "") : `How does this change "${cognitiveStates[stateId].goal}"?`],
      rawTokens: tokens, tokenCount: tokens, wovenTokens: Math.min(tokens, 120), activationScore: 0.75, strength: 100, ageDays: 0,
      concept: linked[0].concept,
    },
    edges: linked.map((s, i) => ({ to: s.id, type: i === 0 ? "supports" : "extends", why: hits.length ? "Shares vocabulary with this strand" : "Active in the current state" })),
    ms: 90 + (clean.length % 110),
  };
}
