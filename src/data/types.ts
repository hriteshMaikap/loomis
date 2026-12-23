export type Modality = "paper" | "note" | "article" | "social" | "media";
export type EdgeType = "supports" | "contradicts" | "extends";
export type StateId = "context-engine" | "graph-memory" | "side-project";
export type OutputMode = "connect" | "architecture" | "challenge" | "plan";

export interface Strand {
  id: string;
  title: string;
  short: string;
  modality: Modality;
  source: string;
  timestamp: string;
  summary: string;
  /** The single sentence loomis would carry into a projection. */
  claim: string;
  entities: string[];
  openQuestions: string[];
  /** Size of the original, untouched source. */
  rawTokens: number;
  /** Size of the passages naive retrieval would fetch. */
  tokenCount: number;
  /** Size after pruning: what actually reaches the model. */
  wovenTokens: number;
  activationScore: number;
  /** Memory strength 0-100. Decays with time, recovers when cited. */
  strength: number;
  ageDays: number;
  concept: string;
}

export interface Edge {
  from: string;
  to: string;
  type: EdgeType;
}

export interface Concept {
  id: string;
  label: string;
  summary: string;
}

export interface Braid {
  id: string;
  title: string;
  insight: string;
  strandIds: string[];
  mode: OutputMode;
}

export interface Projection {
  title: string;
  thesis: string;
  /** One sentence per entry so support can be checked claim by claim. */
  sections: { heading: string; sentences: string[] }[];
  steps: { text: string; size: string }[];
}

export interface TraceStep {
  agent: string;
  kind: "SLM" | "LLM" | "GRAPH";
  ms: number;
  detail: string;
}

export interface CognitiveState {
  id: StateId;
  label: string;
  goal: string;
  focus: string;
  constraints: string[];
  activatedStrandIds: string[];
  prunedStrandIds: string[];
  /** Pruned strands the aperture slider can admit, and the setting that admits them. */
  borderline: { id: string; at: number }[];
  emergingBraids: Braid[];
  projections: Record<OutputMode, Projection>;
  trace: TraceStep[];
}

export interface CaptureSample {
  id: string;
  chip: string;
  mode: "Note" | "URL / X" | "PDF" | "Image" | "Audio";
  input: string;
  strand: Omit<Strand, "id">;
  edges: { to: string; type: EdgeType; why: string }[];
  ms: number;
}
