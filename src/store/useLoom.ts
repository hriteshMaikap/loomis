import { useEffect, useMemo } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { MODE_OUTPUTS, edges as baseEdges, sampleBraids, sampleProjects, strands as baseStrands } from "@/data/mockData";
import type { Braid, Draft, Edge, OutputMode, Project, Strand, Thread } from "@/data/types";
import { detect, embed, type Local } from "@/lib/ollama";
import { cut, focusText, rankStrands, strandText } from "@/lib/select";

export type Verdict = "kept" | "rejected" | "corrected";

interface Saved {
  projects: Project[];
  projectId: string;
  output: OutputMode;
  breadth: number;
  /** Strands the user added to, or removed from, a project by hand. */
  added: Record<string, string[]>;
  removed: Record<string, string[]>;
  captured: Strand[];
  capturedEdges: Edge[];
  strength: Record<string, number>;
  threads: Thread[];
  closed: string[];
  drafts: Record<string, Draft>;
  verdicts: Record<string, Verdict>;
}

interface LoomState extends Saved {
  braidId: string | null;
  paletteOpen: boolean;
  local: Local;
  useModel: boolean;
  vectors: Record<string, number[]>;
  setProject: (id: string) => void;
  saveProject: (p: Project) => void;
  setArchived: (loomId: number, archived: boolean) => void;
  setOutput: (m: OutputMode) => void;
  setBreadth: (n: number) => void;
  addToContext: (id: string) => void;
  removeFromContext: (id: string) => void;
  openBraid: (b: Braid) => void;
  closeBraid: () => void;
  addStrand: (s: Omit<Strand, "id">, links?: Omit<Edge, "from">[]) => string;
  addThread: (text: string, kind: Thread["kind"], strandId?: string) => void;
  closeThread: (key: string) => void;
  saveDraft: (key: string, d: Draft) => void;
  judge: (key: string, v: Verdict, strandIds: string[]) => void;
  setPalette: (open: boolean) => void;
  setUseModel: (on: boolean) => void;
  reset: () => void;
}

const fresh = (): Saved => ({
  projects: sampleProjects, projectId: "context-engine", output: "architecture", breadth: 35,
  added: {}, removed: {}, captured: [], capturedEdges: [], strength: {}, threads: [], closed: [], drafts: {}, verdicts: {},
});

const without = (xs: string[] = [], id: string) => xs.filter((x) => x !== id);
const including = (xs: string[] = [], id: string) => [...without(xs, id), id];

export const useLoom = create<LoomState>()(
  persist(
    (set, get) => ({
      ...fresh(),
      braidId: null,
      paletteOpen: false,
      local: { writer: null, embedder: null },
      useModel: true,
      vectors: {},
      setProject: (id) => {
        const p = get().projects.find((x) => x.id === id);
        if (p && id !== get().projectId) set({ projectId: id, braidId: null, breadth: 35, output: MODE_OUTPUTS[p.mode][0] });
      },
      saveProject: (p) =>
        set((s) => {
          const known = s.projects.some((x) => x.id === p.id);
          return {
            projects: known ? s.projects.map((x) => (x.id === p.id ? p : x)) : [...s.projects, p],
            projectId: p.id,
            braidId: null,
            output: MODE_OUTPUTS[p.mode].includes(s.output) ? s.output : MODE_OUTPUTS[p.mode][0],
          };
        }),
      setArchived: (loomId, archived) => {
        set((s) => ({ projects: s.projects.map((p) => (p.loomId === loomId ? { ...p, archived } : p)) }));
        // Weave and Capture work on the current workspace, so it can't be one that was just put away.
        const { projects, projectId } = get();
        const next = projects.find((p) => !p.archived);
        if (next && projects.find((p) => p.id === projectId)?.archived) get().setProject(next.id);
      },
      setOutput: (output) => set({ output }),
      setBreadth: (breadth) => set({ breadth }),
      addToContext: (id) => set((s) => ({ added: { ...s.added, [s.projectId]: including(s.added[s.projectId], id) }, removed: { ...s.removed, [s.projectId]: without(s.removed[s.projectId], id) } })),
      removeFromContext: (id) => set((s) => ({ removed: { ...s.removed, [s.projectId]: including(s.removed[s.projectId], id) }, added: { ...s.added, [s.projectId]: without(s.added[s.projectId], id) } })),
      openBraid: (b) => {
        b.strandIds.forEach(get().addToContext);
        set({ braidId: b.id, output: b.mode });
      },
      closeBraid: () => set({ braidId: null }),
      addStrand: (strand, links = []) => {
        const id = `S-${String(baseStrands.length + get().captured.length + 1).padStart(2, "0")}`;
        set((s) => ({
          captured: [...s.captured, { ...strand, id, savedFor: [s.projectId] }],
          capturedEdges: [...s.capturedEdges, ...links.map((l) => ({ ...l, from: id }))],
        }));
        get().addToContext(id);
        return id;
      },
      addThread: (text, kind, strandId) =>
        set((s) => (s.threads.some((t) => t.text === text && t.projectId === s.projectId) ? s : { threads: [{ id: crypto.randomUUID(), projectId: s.projectId, text, kind, strandId }, ...s.threads] })),
      closeThread: (key) => set((s) => ({ closed: [...s.closed, key], threads: s.threads.filter((t) => t.id !== key) })),
      saveDraft: (key, d) => set((s) => ({ drafts: { ...s.drafts, [key]: d } })),
      // Keeping a sentence strengthens what it cites; rejecting weakens it. This is what the next selection reads.
      judge: (key, v, ids) =>
        set((s) => {
          if (s.verdicts[key] === v) return s;
          const delta = v === "kept" ? 6 : v === "rejected" ? -12 : -4;
          const strength = { ...s.strength };
          ids.forEach((id) => {
            const now = strength[id] ?? [...baseStrands, ...s.captured].find((x) => x.id === id)?.strength ?? 50;
            strength[id] = Math.max(5, Math.min(100, now + delta));
          });
          return { verdicts: { ...s.verdicts, [key]: v }, strength };
        }),
      setPalette: (paletteOpen) => set({ paletteOpen }),
      setUseModel: (useModel) => set({ useModel }),
      reset: () => set({ ...fresh(), braidId: null, vectors: {} }),
    }),
    {
      name: "loomis",
      version: 1,
      partialize: (s): Saved => Object.fromEntries(Object.keys(fresh()).map((k) => [k, s[k as keyof Saved]])) as unknown as Saved,
    },
  ),
);

/** Looks for local models once, then keeps embeddings for every strand and focus. */
export function useLocalModels() {
  const { local, captured, projects, projectId, vectors } = useLoom();
  useEffect(() => { detect().then((found) => useLoom.setState({ local: found })); }, []);
  const project = projects.find((p) => p.id === projectId) ?? projects[0];
  useEffect(() => {
    if (!local.embedder) return;
    const want: [string, string][] = [...baseStrands, ...captured].map((s) => [s.id, `search_document: ${strandText(s)}`]);
    want.push([`focus:${focusText(project)}`, `search_query: ${focusText(project)}`]);
    const missing = want.filter(([k]) => !vectors[k]);
    if (!missing.length) return;
    embed(local.embedder, missing.map(([, t]) => t))
      .then((out) => useLoom.setState((s) => ({ vectors: { ...s.vectors, ...Object.fromEntries(missing.map(([k], i) => [k, out[i]])) } })))
      .catch(() => useLoom.setState((s) => ({ local: { ...s.local, embedder: null } })));
  }, [local.embedder, captured, project, vectors]);
}

/** The one place that decides what is in context. Every page reads from here. */
export function useSelection() {
  const { projects, projectId, breadth, added, removed, captured, capturedEdges, strength, vectors } = useLoom();
  return useMemo(() => {
    const t0 = performance.now();
    const state = projects.find((p) => p.id === projectId) ?? projects[0];
    const all: Strand[] = [...baseStrands, ...captured].map((s) => ({ ...s, strength: strength[s.id] ?? s.strength }));
    const edges = [...baseEdges, ...capturedEdges];
    const ranked = rankStrands({ project: state, strands: all, edges, vectors: { query: vectors[`focus:${focusText(state)}`], strands: vectors } });
    const inc = added[state.id] ?? [], exc = removed[state.id] ?? [];
    const auto = new Set(cut(ranked, breadth).map((r) => r.id));
    const why = new Map(ranked.map((r) => [r.id, inc.includes(r.id) ? "Added by you" : r.why]));
    const byId = new Map(all.map((s) => [s.id, s]));
    const activated = ranked.filter((r) => !exc.includes(r.id) && (auto.has(r.id) || inc.includes(r.id))).map((r) => byId.get(r.id)!);
    const activeIds = new Set(activated.map((s) => s.id));
    const woven = activated.reduce((n, s) => n + s.wovenTokens, 0);
    const candidate = all.reduce((n, s) => n + s.tokenCount, 0);
    return { state, all, byId, edges, activated, activeIds, why, ranked, woven, candidate, reduction: Math.round((1 - woven / candidate) * 100), selectMs: Math.max(1, Math.round(performance.now() - t0)) };
  }, [projects, projectId, breadth, added, removed, captured, capturedEdges, strength, vectors]);
}

export interface OpenThread { key: string; text: string; kind: Thread["kind"]; strandId?: string }

/** Questions your sources leave open, plus what you chose to follow up. */
export function useThreads(): OpenThread[] {
  const { activated, state } = useSelection();
  const { threads, closed } = useLoom();
  return useMemo(() => [
    ...threads.filter((t) => t.projectId === state.id).map((t) => ({ key: t.id, text: t.text, kind: t.kind, strandId: t.strandId })),
    ...activated.flatMap((s) => s.openQuestions.map((q) => ({ key: q, text: q, kind: "question" as const, strandId: s.id }))).filter((t) => !closed.includes(t.key)),
  ], [activated, state.id, threads, closed]);
}

/** Braids among the strands in context: the written ones for samples, then linked groups found in the graph. */
export function useBraids(): Braid[] {
  const { state, activated, activeIds, edges, byId } = useSelection();
  return useMemo(() => {
    const written = (sampleBraids[state.id] ?? []).map((b) => ({ ...b, strandIds: b.strandIds.filter((id) => activeIds.has(id)) })).filter((b) => b.strandIds.length > 1);
    const used = new Set(written.flatMap((b) => b.strandIds));
    const found: Braid[] = [];
    for (const s of activated) {
      if (used.has(s.id)) continue;
      const links = edges.filter((e) => (e.from === s.id && activeIds.has(e.to)) || (e.to === s.id && activeIds.has(e.from))).slice(0, 3);
      if (!links.length) continue;
      const ids = [...new Set([s.id, ...links.flatMap((e) => [e.from, e.to])])];
      ids.forEach((id) => used.add(id));
      const e = links[0];
      const clash = links.some((l) => l.type === "contradicts");
      found.push({
        id: `found-${s.id}`, title: s.entities[0] ?? s.short, strandIds: ids, mode: clash ? "challenge" : "connect",
        insight: `“${byId.get(e.from)!.short}” ${e.type === "contradicts" ? "disagrees with" : e.type === "extends" ? "builds on" : "supports"} “${byId.get(e.to)!.short}”. ${clash ? "Worth settling before you rely on either." : "Open it to see what they add up to."}`,
      });
    }
    return [...written, ...found];
  }, [state.id, activated, activeIds, edges, byId]);
}
