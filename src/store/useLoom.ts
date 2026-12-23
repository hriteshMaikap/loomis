import { useMemo } from "react";
import { create } from "zustand";
import { cognitiveStates, edges as baseEdges, strands as baseStrands } from "@/data/mockData";
import type { Edge, OutputMode, StateId, Strand } from "@/data/types";

type Override = "pin" | "prune";

interface LoomState {
  stateId: StateId;
  mode: OutputMode;
  aperture: number;
  overrides: Record<StateId, Record<string, Override>>;
  braidId: string | null;
  session: Strand[];
  sessionEdges: Edge[];
  strength: Record<string, number>;
  resolved: string[];
  paletteOpen: boolean;
  setState: (id: StateId) => void;
  setMode: (m: OutputMode) => void;
  setAperture: (n: number) => void;
  setOverride: (id: string, to: Override) => void;
  clearOverrides: () => void;
  openBraid: (id: string) => void;
  closeBraid: () => void;
  addStrand: (s: Omit<Strand, "id">, links?: Omit<Edge, "from">[]) => string;
  reactivate: (id: string) => void;
  resolve: (q: string) => void;
  setPalette: (open: boolean) => void;
}

const noOverrides = () => ({ "context-engine": {}, "graph-memory": {}, "side-project": {} });

export const useLoom = create<LoomState>((set, get) => ({
  stateId: "context-engine",
  mode: "architecture",
  aperture: 35,
  overrides: noOverrides(),
  braidId: null,
  session: [],
  sessionEdges: [],
  strength: {},
  resolved: [],
  paletteOpen: false,
  setState: (stateId) => {
    if (stateId !== get().stateId) set({ stateId, braidId: null, aperture: 35 });
  },
  setMode: (mode) => set({ mode }),
  setAperture: (aperture) => set({ aperture }),
  setOverride: (id, to) =>
    set((s) => ({ overrides: { ...s.overrides, [s.stateId]: { ...s.overrides[s.stateId], [id]: to } } })),
  clearOverrides: () => set((s) => ({ overrides: { ...s.overrides, [s.stateId]: {} }, aperture: 35, braidId: null })),
  openBraid: (id) =>
    set((s) => {
      const braid = cognitiveStates[s.stateId].emergingBraids.find((b) => b.id === id);
      if (!braid) return s;
      const pins = Object.fromEntries(braid.strandIds.map((x) => [x, "pin" as const]));
      return {
        braidId: id,
        mode: braid.mode,
        overrides: { ...s.overrides, [s.stateId]: { ...s.overrides[s.stateId], ...pins } },
      };
    }),
  closeBraid: () => set({ braidId: null }),
  addStrand: (strand, links = []) => {
    const id = `S-${String(baseStrands.length + get().session.length + 1).padStart(2, "0")}`;
    set((s) => ({
      session: [...s.session, { ...strand, id }],
      sessionEdges: [...s.sessionEdges, ...links.map((l) => ({ ...l, from: id }))],
      overrides: { ...s.overrides, [s.stateId]: { ...s.overrides[s.stateId], [id]: "pin" } },
    }));
    return id;
  },
  reactivate: (id) =>
    set((s) => ({
      strength: { ...s.strength, [id]: 100 },
      overrides: { ...s.overrides, [s.stateId]: { ...s.overrides[s.stateId], [id]: "pin" } },
    })),
  resolve: (q) => set((s) => ({ resolved: [...s.resolved, q] })),
  setPalette: (paletteOpen) => set({ paletteOpen }),
}));

/** Relevance of a strand to a state: activated first, borderline next, the rest last. */
export function relevance(stateId: StateId, id: string): number {
  const st = cognitiveStates[stateId];
  const a = st.activatedStrandIds.indexOf(id);
  if (a >= 0) return 0.96 - a * 0.035;
  const b = st.borderline.findIndex((x) => x.id === id);
  if (b >= 0) return 0.61 - b * 0.07;
  const p = st.prunedStrandIds.indexOf(id);
  return p >= 0 ? 0.38 - p * 0.022 : 0.9;
}

/** The one place that decides what is lit. Every page reads from here. */
export function useSelection() {
  const { stateId, aperture, overrides, session, sessionEdges, strength } = useLoom();
  return useMemo(() => {
    const state = cognitiveStates[stateId];
    const all: Strand[] = [...baseStrands, ...session].map((s) => ({ ...s, strength: strength[s.id] ?? s.strength }));
    const admitted = new Set(state.borderline.filter((b) => aperture >= b.at).map((b) => b.id));
    const ov = overrides[stateId];
    const isOn = (id: string) =>
      ov[id] ? ov[id] === "pin" : state.activatedStrandIds.includes(id) || admitted.has(id);
    const byRel = (a: Strand, b: Strand) => relevance(stateId, b.id) - relevance(stateId, a.id);
    const activated = all.filter((s) => isOn(s.id)).sort(byRel);
    const pruned = all.filter((s) => !isOn(s.id)).sort(byRel);
    const sum = (xs: Strand[], k: "tokenCount" | "wovenTokens" | "rawTokens") => xs.reduce((n, s) => n + s[k], 0);
    const woven = sum(activated, "wovenTokens");
    const candidate = sum(all, "tokenCount");
    return {
      state,
      all,
      byId: new Map(all.map((s) => [s.id, s])),
      edges: [...baseEdges, ...sessionEdges],
      activated,
      pruned,
      activeIds: new Set(activated.map((s) => s.id)),
      woven,
      candidate,
      reduction: Math.round((1 - woven / candidate) * 100),
    };
  }, [stateId, aperture, overrides, session, sessionEdges, strength]);
}

export function useOpenQuestions() {
  const { activated } = useSelection();
  const resolved = useLoom((s) => s.resolved);
  return useMemo(
    () => activated.flatMap((s) => s.openQuestions.map((q) => ({ q, strand: s }))).filter((x) => !resolved.includes(x.q)),
    [activated, resolved],
  );
}
