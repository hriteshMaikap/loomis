export type Modality = "paper" | "note" | "article" | "social" | "media";
export type EdgeType = "supports" | "contradicts" | "extends";
export type ProjectMode = "learning" | "building";
export type OutputMode = "explain" | "connect" | "challenge" | "architecture" | "plan";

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
  /** Projects this was saved or pinned under: the reason it was kept. */
  savedFor?: string[];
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

/** A main idea the user is pursuing, with what they need from it right now. */
export interface Project {
  id: string;
  /** The loom in the backend that this workspace belongs to, once it has been opened. */
  loomId?: number;
  /** Archived looms are left out of the switcher and search. */
  archived?: boolean;
  label: string;
  mode: ProjectMode;
  goal: string;
  problem: string;
  constraints: string[];
  /** Sample strands that were saved while this project was running. */
  seeds: string[];
}

/** A draft and exactly what it was written from. */
export interface Draft {
  doc: Projection;
  used: string[];
  by: "sample" | "assembled" | "model";
  model?: string;
  question?: string;
  selectMs: number;
  writeMs: number;
  at: number;
}

export interface Thread {
  id: string;
  projectId: string;
  text: string;
  kind: "question" | "next";
  strandId?: string;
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
