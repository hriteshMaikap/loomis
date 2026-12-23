import type { CaptureSample, CognitiveState, Concept, Edge, Modality, OutputMode, StateId, Strand } from "./types";
import { projections } from "./projections";

export const MODALITY: Record<Modality, { label: string; plural: string; color: string }> = {
  paper: { label: "Paper", plural: "Papers", color: "#7DD3FC" },
  note: { label: "Note", plural: "Notes", color: "#C084FC" },
  article: { label: "Article", plural: "Articles", color: "#2DD4BF" },
  social: { label: "Thread", plural: "Threads", color: "#FB7185" },
  media: { label: "Media", plural: "Media", color: "#B5E655" },
};
export const MODALITIES = Object.keys(MODALITY) as Modality[];

export const OUTPUT_MODES: Record<OutputMode, { label: string; blurb: string }> = {
  connect: { label: "Connect Ideas", blurb: "Find what these strands say together" },
  architecture: { label: "Draft Architecture", blurb: "Turn them into a system design" },
  challenge: { label: "Challenge Assumptions", blurb: "Look for the weakest claim" },
  plan: { label: "Action Plan", blurb: "Decide what to do this week" },
};

export const strands: Strand[] = [
  {
    id: "S-01", title: "HippoRAG: Neurobiologically Inspired Long-Term Memory for LLMs", short: "HippoRAG", modality: "paper",
    source: "arXiv 2405.14831", timestamp: "Oct 14, 09:12",
    summary: "Builds a schemaless knowledge graph from passages, then runs Personalized PageRank from the query's entities. Multi-hop retrieval happens in one step instead of an iterative loop.",
    claim: "Personalized PageRank over an entity graph answers multi-hop questions in a single retrieval step.",
    entities: ["Personalized PageRank", "Hippocampal indexing", "Multi-hop retrieval"],
    openQuestions: ["Can PageRank be seeded from an active goal instead of a query?"],
    rawTokens: 28400, tokenCount: 1420, wovenTokens: 210, activationScore: 0.91, strength: 88, ageDays: 9, concept: "C-1",
  },
  {
    id: "S-02", title: "From Local to Global: A Graph RAG Approach to Query-Focused Summarization", short: "Graph RAG", modality: "paper",
    source: "arXiv 2404.16130", timestamp: "Oct 11, 21:40",
    summary: "Extracts an entity graph, partitions it into communities and pre-writes a summary for each. Global questions are answered from community summaries rather than raw chunks.",
    claim: "Pre-computed community summaries answer whole-corpus questions that chunk retrieval cannot.",
    entities: ["Community detection", "Entity graph", "Global summarization"],
    openQuestions: ["How often must community summaries be rebuilt as notes arrive?"],
    rawTokens: 27600, tokenCount: 1380, wovenTokens: 230, activationScore: 0.87, strength: 84, ageDays: 12, concept: "C-2",
  },
  {
    id: "S-03", title: "Lost in the Middle: How Language Models Use Long Contexts", short: "Lost in the Middle", modality: "paper",
    source: "arXiv 2307.03172", timestamp: "Sep 28, 18:05",
    summary: "Models use information best at the start or end of the context, and noticeably worse in the middle. More retrieved documents does not mean more used documents.",
    claim: "Accuracy falls when the relevant passage sits in the middle of a long context.",
    entities: ["Position bias", "Long context", "Multi-document QA"],
    openQuestions: ["Does position bias still matter below 2k tokens?"],
    rawTokens: 16900, tokenCount: 1180, wovenTokens: 160, activationScore: 0.94, strength: 92, ageDays: 25, concept: "C-5",
  },
  {
    id: "S-04", title: "LLMLingua: Compressing Prompts for Accelerated Inference", short: "LLMLingua", modality: "paper",
    source: "arXiv 2310.05736", timestamp: "Oct 02, 08:31",
    summary: "A small language model scores token perplexity and drops what the large model can infer. A budget controller spends compression unevenly across the prompt.",
    claim: "A small model can decide what a large model does not need to read.",
    entities: ["Prompt compression", "Perplexity scoring", "Budget controller"],
    openQuestions: ["Is token-level pruning too fine when the unit of meaning is a claim?"],
    rawTokens: 20700, tokenCount: 1240, wovenTokens: 190, activationScore: 0.89, strength: 79, ageDays: 21, concept: "C-4",
  },
  {
    id: "S-05", title: "SLM context pruning: what I actually need", short: "SLM pruning notes", modality: "note",
    source: "Notion", timestamp: "Oct 19, 23:16",
    summary: "Prune whole claims, not tokens. The pruner only needs a keep or drop decision plus a reason, which a 1.5B model can give in under 100 ms.",
    claim: "Pruning is a yes or no decision per claim, so it does not need a frontier model.",
    entities: ["Claim-level pruning", "SLM", "Latency budget"],
    openQuestions: ["What is the cost of a wrong drop compared with a wrong keep?"],
    rawTokens: 1900, tokenCount: 640, wovenTokens: 180, activationScore: 0.96, strength: 95, ageDays: 4, concept: "C-4",
  },
  {
    id: "S-06", title: "State is a query, not a filter", short: "State is a query", modality: "note",
    source: "Obsidian", timestamp: "Oct 20, 07:48",
    summary: "If the goal, constraints and open questions are written down, they can seed retrieval directly. The user's typed prompt becomes a small correction on top.",
    claim: "An explicit goal retrieves better than the prompt, because the prompt leaves the goal out.",
    entities: ["Cognitive state", "Goal-seeded retrieval", "Intent"],
    openQuestions: ["How do I detect that the state has gone stale?"],
    rawTokens: 1100, tokenCount: 420, wovenTokens: 150, activationScore: 0.93, strength: 90, ageDays: 3, concept: "C-6",
  },
  {
    id: "S-07", title: "Edge types I keep reaching for", short: "Edge types", modality: "note",
    source: "Obsidian", timestamp: "Oct 08, 22:10",
    summary: "Three edges cover nearly everything I write in margins: supports, contradicts, extends. 'Related to' is the edge I add when I have not thought about it.",
    claim: "Three typed edges are enough, and an untyped edge signals unfinished thinking.",
    entities: ["Typed relations", "Contradiction", "Ontology"],
    openQuestions: ["Should an edge carry confidence, or only a type?"],
    rawTokens: 900, tokenCount: 380, wovenTokens: 120, activationScore: 0.78, strength: 66, ageDays: 15, concept: "C-2",
  },
  {
    id: "S-08", title: "Why my bookmarks never become projects", short: "Unused bookmarks", modality: "note",
    source: "Notion", timestamp: "Aug 30, 01:22",
    summary: "I went through 212 bookmarks. Eleven had been opened twice. The ones I used were all saved while a project was already running.",
    claim: "Saved material gets used when a project is already active at the moment of saving.",
    entities: ["Collector's fallacy", "Active project", "Reuse"],
    openQuestions: ["Would asking 'what is this for?' at capture be too much friction?"],
    rawTokens: 1400, tokenCount: 520, wovenTokens: 140, activationScore: 0.62, strength: 31, ageDays: 54, concept: "C-8",
  },
  {
    id: "S-09", title: "Context engineering is budget engineering", short: "Budget engineering", modality: "article",
    source: "Web clip", timestamp: "Oct 16, 12:55",
    summary: "Treats the context window as a budget with line items: instructions, state, evidence, scratch space. Each line has an owner and a ceiling.",
    claim: "Give each part of the prompt its own ceiling, or evidence will crowd out instructions.",
    entities: ["Context budget", "Prompt layout", "Evidence ceiling"],
    openQuestions: ["Who arbitrates when two line items both want more room?"],
    rawTokens: 5200, tokenCount: 980, wovenTokens: 170, activationScore: 0.85, strength: 81, ageDays: 7, concept: "C-5",
  },
  {
    id: "S-10", title: "Entity resolution is the hard part of knowledge graphs", short: "Entity resolution", modality: "article",
    source: "Web clip", timestamp: "Sep 19, 16:27",
    summary: "Extraction demos look good because they run on one document. Across hundreds, 'RAG', 'retrieval augmentation' and 'retrieval' split into three nodes and every path breaks.",
    claim: "Duplicate entities break multi-hop paths long before extraction quality does.",
    entities: ["Entity resolution", "Canonical names", "Graph quality"],
    openQuestions: ["Can an SLM merge aliases at write time without a review queue?"],
    rawTokens: 6800, tokenCount: 1120, wovenTokens: 190, activationScore: 0.81, strength: 58, ageDays: 34, concept: "C-3",
  },
  {
    id: "S-11", title: "Designing calm interfaces for dense information", short: "Calm interfaces", modality: "article",
    source: "Web clip", timestamp: "Aug 22, 10:03",
    summary: "Dense screens feel calm when only one thing is lit at a time. Dim what is out of scope instead of hiding it, so people keep their sense of place.",
    claim: "Dim out-of-scope items rather than hiding them, so people keep their bearings.",
    entities: ["Progressive disclosure", "Visual hierarchy", "Dimming"],
    openQuestions: ["At what density does dimming stop working?"],
    rawTokens: 4300, tokenCount: 860, wovenTokens: 150, activationScore: 0.54, strength: 27, ageDays: 62, concept: "C-8",
  },
  {
    id: "S-12", title: "Agentic memory should forget on purpose", short: "Forget on purpose", modality: "social",
    source: "X thread", timestamp: "Oct 17, 19:34",
    summary: "Nine posts arguing that agents degrade because memory only grows. Proposes decay by default, with strength restored each time a memory is used.",
    claim: "Memory should decay by default and recover strength only when it is used.",
    entities: ["Memory decay", "Reinforcement", "Forgetting curve"],
    openQuestions: ["Should decay be based on time or on number of sessions?"],
    rawTokens: 1800, tokenCount: 610, wovenTokens: 160, activationScore: 0.88, strength: 86, ageDays: 6, concept: "C-7",
  },
  {
    id: "S-13", title: "Token budgets are the new latency", short: "Token budgets", modality: "social",
    source: "X thread", timestamp: "Sep 05, 14:18",
    summary: "Every extra thousand tokens costs money and time to first token, and users feel both. Set a budget per request and hold it.",
    claim: "Set the token budget before retrieval, not after.",
    entities: ["Token budget", "Time to first token", "Cost"],
    openQuestions: ["Should the budget flex with question difficulty?"],
    rawTokens: 1200, tokenCount: 480, wovenTokens: 140, activationScore: 0.71, strength: 38, ageDays: 48, concept: "C-5",
  },
  {
    id: "S-14", title: "Do graph indexes survive contact with messy notes?", short: "Messy notes thread", modality: "social",
    source: "Reddit thread", timestamp: "Oct 05, 20:51",
    summary: "Sixty comments from people who tried graph indexes on personal notes. Common failure: short notes have no entities to link, so half the graph is orphans.",
    claim: "Short personal notes produce orphan nodes unless context is added at capture.",
    entities: ["Orphan nodes", "Personal notes", "Graph index"],
    openQuestions: ["Does attaching the active state at capture fix orphan notes?"],
    rawTokens: 7400, tokenCount: 1190, wovenTokens: 180, activationScore: 0.76, strength: 61, ageDays: 18, concept: "C-3",
  },
  {
    id: "S-15", title: "Whiteboard: three-tier memory", short: "Three-tier whiteboard", modality: "media",
    source: "Photo", timestamp: "Oct 09, 17:20",
    summary: "Three boxes left to right: working state, episodic log, semantic graph. An arrow back from graph to state is labelled 'only when the goal changes'.",
    claim: "Consolidated knowledge should flow back into working state only when the goal changes.",
    entities: ["Working memory", "Episodic log", "Consolidation"],
    openQuestions: ["What triggers promotion from episodic to semantic?"],
    rawTokens: 1300, tokenCount: 560, wovenTokens: 150, activationScore: 0.8, strength: 72, ageDays: 14, concept: "C-7",
  },
  {
    id: "S-16", title: "Walk memo: the aperture idea", short: "Aperture memo", modality: "media",
    source: "Voice memo, 0:48", timestamp: "Aug 18, 07:05",
    summary: "\"What if it isn't search at all. You set what you're working on, and the thing narrows, like a camera. You'd see what it left out, and you could argue with it.\"",
    claim: "Show what was left out, so the user can argue with the selection.",
    entities: ["Aperture", "Selection transparency", "User override"],
    openQuestions: ["How does the user argue with a pruning decision?"],
    rawTokens: 1100, tokenCount: 800, wovenTokens: 130, activationScore: 0.67, strength: 22, ageDays: 66, concept: "C-6",
  },
];

/** Ordered left to right along the graph's central spine. */
export const concepts: Concept[] = [
  { id: "C-1", label: "Retrieval", summary: "How relevant material is found: by similarity, by graph traversal, or by goal." },
  { id: "C-2", label: "Knowledge graph", summary: "Claims and entities joined by typed relations." },
  { id: "C-3", label: "Entity resolution", summary: "Recognising that two names mean one thing." },
  { id: "C-4", label: "Context pruning", summary: "Deciding what the model does not need to read." },
  { id: "C-5", label: "Token budget", summary: "Treating the context window as a scarce resource." },
  { id: "C-6", label: "Cognitive state", summary: "The goal, constraints and open questions in force right now." },
  { id: "C-7", label: "Memory decay", summary: "Letting unused memories weaken and used ones recover." },
  { id: "C-8", label: "Synthesis", summary: "Turning collected material into something new." },
];

export const edges: Edge[] = [
  { from: "S-01", to: "S-02", type: "extends" },
  { from: "S-01", to: "S-06", type: "supports" },
  { from: "S-10", to: "S-01", type: "contradicts" },
  { from: "S-14", to: "S-02", type: "contradicts" },
  { from: "S-07", to: "S-02", type: "extends" },
  { from: "S-10", to: "S-14", type: "supports" },
  { from: "S-03", to: "S-05", type: "supports" },
  { from: "S-04", to: "S-05", type: "supports" },
  { from: "S-05", to: "S-04", type: "contradicts" },
  { from: "S-09", to: "S-13", type: "extends" },
  { from: "S-03", to: "S-09", type: "supports" },
  { from: "S-13", to: "S-04", type: "supports" },
  { from: "S-06", to: "S-08", type: "extends" },
  { from: "S-16", to: "S-06", type: "extends" },
  { from: "S-12", to: "S-15", type: "supports" },
  { from: "S-15", to: "S-06", type: "extends" },
  { from: "S-12", to: "S-05", type: "supports" },
  { from: "S-08", to: "S-14", type: "supports" },
  { from: "S-11", to: "S-16", type: "supports" },
  { from: "S-07", to: "S-15", type: "extends" },
];

const except = (ids: string[]) => strands.map((s) => s.id).filter((id) => !ids.includes(id));
const CE = ["S-05", "S-03", "S-06", "S-04", "S-12", "S-02", "S-09"];
const GM = ["S-01", "S-12", "S-02", "S-10", "S-14", "S-07"];
const SP = ["S-06", "S-08", "S-05", "S-16", "S-15", "S-09", "S-11", "S-13"];

export const cognitiveStates: Record<StateId, CognitiveState> = {
  "context-engine": {
    id: "context-engine", label: "Context Engine V1",
    goal: "Ship state-aware retrieval prototype",
    focus: "Prove that a written-down goal selects better context than a search query does.",
    constraints: ["Under 1,500 tokens of evidence", "Pruner under 100 ms", "Runs on one laptop GPU"],
    activatedStrandIds: CE, prunedStrandIds: except(CE),
    borderline: [{ id: "S-13", at: 50 }, { id: "S-01", at: 68 }, { id: "S-16", at: 86 }],
    emergingBraids: [
      { id: "ce-1", title: "Dynamic context pruning", insight: "Two papers explain why long contexts fail. Your notes and one thread arrive at the same fix: let a small model drop whole claims.", strandIds: ["S-03", "S-04", "S-12", "S-05", "S-06"], mode: "architecture" },
      { id: "ce-2", title: "The goal as the query", insight: "Your state note and HippoRAG describe the same mechanism. Seed the graph walk with the goal and the prompt becomes optional.", strandIds: ["S-06", "S-01", "S-16"], mode: "connect" },
      { id: "ce-3", title: "Context as a budget", insight: "Three sources set a ceiling before retrieval. None of them says who decides when the ceiling is too low.", strandIds: ["S-09", "S-13", "S-03"], mode: "challenge" },
    ],
    projections: projections["context-engine"],
    trace: [
      { agent: "State Reader", kind: "SLM", ms: 42, detail: "Read goal, 3 constraints and the open questions." },
      { agent: "Graph Traverser", kind: "GRAPH", ms: 67, detail: "Walked 2 hops from Context pruning and Cognitive state." },
      { agent: "Context Pruner", kind: "SLM", ms: 88, detail: "Judged all 16 strands against the goal, claim by claim." },
      { agent: "Architect Agent", kind: "LLM", ms: 1840, detail: "Wrote the projection from the woven context only." },
    ],
  },
  "graph-memory": {
    id: "graph-memory", label: "Graph RAG & Memory",
    goal: "Benchmark entity extraction & decay algorithms",
    focus: "Find out whether graph retrieval holds up on short, messy personal notes.",
    constraints: ["Personal notes, not Wikipedia", "Two decay curves at most", "Results by Friday"],
    activatedStrandIds: GM, prunedStrandIds: except(GM),
    borderline: [{ id: "S-15", at: 50 }, { id: "S-06", at: 68 }, { id: "S-08", at: 86 }],
    emergingBraids: [
      { id: "gm-1", title: "Graphs break on aliases", insight: "An article and a Reddit thread report the same failure from different ends: split entities and orphan notes. HippoRAG depends on neither happening.", strandIds: ["S-10", "S-14", "S-01"], mode: "challenge" },
      { id: "gm-2", title: "Decay with consolidation", insight: "A thread wants memories to fade. Your whiteboard wants them promoted. Both need the same signal: was this used?", strandIds: ["S-12", "S-15"], mode: "architecture" },
      { id: "gm-3", title: "Typed edges as summaries", insight: "Graph RAG writes a summary per community. Your three edge types may give the same overview for far less work.", strandIds: ["S-02", "S-07", "S-01"], mode: "connect" },
    ],
    projections: projections["graph-memory"],
    trace: [
      { agent: "State Reader", kind: "SLM", ms: 39, detail: "Read goal, 3 constraints and the open questions." },
      { agent: "Graph Traverser", kind: "GRAPH", ms: 91, detail: "Walked 2 hops from Knowledge graph and Memory decay." },
      { agent: "Context Pruner", kind: "SLM", ms: 84, detail: "Judged all 16 strands against the goal, claim by claim." },
      { agent: "Architect Agent", kind: "LLM", ms: 1610, detail: "Wrote the projection from the woven context only." },
    ],
  },
  "side-project": {
    id: "side-project", label: "Side Project Spec",
    goal: "Translate saved research into product architecture",
    focus: "Decide what the first version of loomis does, and what it refuses to do.",
    constraints: ["One person, evenings only", "Demo before backend", "One screen people remember"],
    activatedStrandIds: SP, prunedStrandIds: except(SP),
    borderline: [{ id: "S-12", at: 50 }, { id: "S-07", at: 68 }, { id: "S-14", at: 86 }],
    emergingBraids: [
      { id: "sp-1", title: "Show what was left out", insight: "A voice memo from a walk and an article on calm interfaces agree: dim the pruned strands and let people pull them back.", strandIds: ["S-16", "S-11"], mode: "architecture" },
      { id: "sp-2", title: "Capture needs a reason", insight: "Your bookmark audit found that saving only pays off during an active project. Attaching the state at capture makes that automatic.", strandIds: ["S-08", "S-06", "S-15"], mode: "connect" },
      { id: "sp-3", title: "Small enough to finish", insight: "Budgets, claim-level pruning and three memory tiers all argue for one narrow loop over a broad note-taking app.", strandIds: ["S-05", "S-09", "S-13", "S-15"], mode: "plan" },
    ],
    projections: projections["side-project"],
    trace: [
      { agent: "State Reader", kind: "SLM", ms: 44, detail: "Read goal, 3 constraints and the open questions." },
      { agent: "Graph Traverser", kind: "GRAPH", ms: 58, detail: "Walked 2 hops from Synthesis and Cognitive state." },
      { agent: "Context Pruner", kind: "SLM", ms: 93, detail: "Judged all 16 strands against the goal, claim by claim." },
      { agent: "Architect Agent", kind: "LLM", ms: 1975, detail: "Wrote the projection from the woven context only." },
    ],
  },
};
export const STATE_IDS = Object.keys(cognitiveStates) as StateId[];

export const samples: CaptureSample[] = [
  {
    id: "paper", chip: "Sample arXiv Paper", mode: "PDF", ms: 184,
    input: "MemGPT: Towards LLMs as Operating Systems\narXiv 2310.08560 · 13 pages\n\nWe propose virtual context management, a technique drawing inspiration from hierarchical memory systems in traditional operating systems, which provide the illusion of an extended virtual memory via paging between physical memory and disk.",
    strand: {
      title: "MemGPT: Towards LLMs as Operating Systems", short: "MemGPT", modality: "paper", source: "arXiv 2310.08560", timestamp: "Just now",
      summary: "Borrows virtual memory from operating systems. The model pages information between a small main context and large external storage using function calls.",
      claim: "The model itself can page memories in and out of a small working context.",
      entities: ["Virtual context", "Paging", "Memory hierarchy", "Function calls"],
      openQuestions: ["Should the model page its own memory, or should a smaller model do it?", "What happens when a needed page is never requested?"],
      rawTokens: 18200, tokenCount: 1210, wovenTokens: 190, activationScore: 0.86, strength: 100, ageDays: 0, concept: "C-7",
    },
    edges: [
      { to: "S-15", type: "supports", why: "Same split between working and stored memory" },
      { to: "S-12", type: "extends", why: "Adds eviction to the idea of forgetting" },
      { to: "S-05", type: "contradicts", why: "Large model manages memory, not a small one" },
      { to: "S-03", type: "supports", why: "Both favour a small active context" },
      { to: "S-09", type: "extends", why: "Paging as a way to stay in budget" },
    ],
  },
  {
    id: "thread", chip: "Sample X Thread", mode: "URL / X", ms: 121,
    input: "x.com/… · thread, 6 posts\n\n1/ We moved routing from a frontier model to a 1.5B model. Quality held. Latency fell off a cliff.\n2/ Routing is classification wearing a trench coat. Treat it that way.\n3/ The hard part was labelling 400 examples of 'this one needs the big model'.",
    strand: {
      title: "Routing is classification wearing a trench coat", short: "Routing thread", modality: "social", source: "X thread", timestamp: "Just now",
      summary: "A team moved request routing to a 1.5B model with no quality loss. The effort went into labelling examples of when the big model is needed.",
      claim: "Routing is a classification task, and a small model can own it.",
      entities: ["Model routing", "SLM", "Classification", "Labelled examples"],
      openQuestions: ["How few labelled examples are enough for one person's data?"],
      rawTokens: 900, tokenCount: 420, wovenTokens: 130, activationScore: 0.83, strength: 100, ageDays: 0, concept: "C-4",
    },
    edges: [
      { to: "S-05", type: "supports", why: "Small models handle yes or no decisions" },
      { to: "S-13", type: "supports", why: "Latency as the reason to act" },
      { to: "S-04", type: "extends", why: "From scoring tokens to scoring requests" },
    ],
  },
  {
    id: "sketch", chip: "Sample Architecture Sketch", mode: "Image", ms: 312,
    input: "whiteboard-1107.jpg · 2.4 MB",
    strand: {
      title: "Sketch: capture, prune and weave loop", short: "Loop sketch", modality: "media", source: "Photo", timestamp: "Just now",
      summary: "A loop with four boxes: capture, graph, pruner, weave. A dashed arrow runs from weave back to graph, labelled 'cited = stronger'.",
      claim: "Being cited in an output should strengthen the source memory.",
      entities: ["Feedback loop", "Citation strength", "Pruner", "Graph"],
      openQuestions: ["Does strengthening cited strands create an echo chamber?"],
      rawTokens: 1100, tokenCount: 510, wovenTokens: 140, activationScore: 0.8, strength: 100, ageDays: 0, concept: "C-8",
    },
    edges: [
      { to: "S-15", type: "extends", why: "Adds a return path to the three tiers" },
      { to: "S-12", type: "supports", why: "Use restores strength" },
      { to: "S-16", type: "extends", why: "Gives the aperture something to learn from" },
    ],
  },
  {
    id: "memo", chip: "Sample Voice Memo", mode: "Audio", ms: 246,
    input: "memo-0712.m4a · 0:36\n\n\"Okay so, the thing I keep missing is that a question should be a first-class object. Not a note with a question mark. If a paper answers it three weeks later, it should just… close.\"",
    strand: {
      title: "Memo: questions as first-class objects", short: "Questions memo", modality: "media", source: "Voice memo, 0:36", timestamp: "Just now",
      summary: "Open questions should be nodes of their own, so that later captures can answer and close them without anyone searching.",
      claim: "An open question should be a node that later captures can close.",
      entities: ["Open question", "Question node", "Auto-resolution"],
      openQuestions: ["Who confirms that a question was really answered?"],
      rawTokens: 640, tokenCount: 330, wovenTokens: 110, activationScore: 0.79, strength: 100, ageDays: 0, concept: "C-6",
    },
    edges: [
      { to: "S-06", type: "extends", why: "Questions become part of the state" },
      { to: "S-07", type: "contradicts", why: "Needs a fourth edge type: answers" },
      { to: "S-08", type: "supports", why: "Gives saved items a reason to exist" },
    ],
  },
];

export const telemetry = {
  routing: { slm: 84, llm: 16, calls: 1284 },
  /** Average share of retrieved tokens removed before the frontier call, by week. */
  compression: [
    { week: "Sep 1", pct: 71 }, { week: "Sep 8", pct: 74 }, { week: "Sep 15", pct: 78 }, { week: "Sep 22", pct: 77 },
    { week: "Sep 29", pct: 83 }, { week: "Oct 6", pct: 86 }, { week: "Oct 13", pct: 89 }, { week: "Oct 20", pct: 91 },
  ],
  stages: [
    { stage: "Extract entities", model: "Qwen-SLM-Extractor", kind: "SLM", p50: 184, p95: 310, calls: 412 },
    { stage: "Read state", model: "Qwen-SLM-State", kind: "SLM", p50: 42, p95: 71, calls: 231 },
    { stage: "Traverse graph", model: "Personalized PageRank", kind: "GRAPH", p50: 67, p95: 140, calls: 231 },
    { stage: "Prune context", model: "Qwen-SLM-Pruner", kind: "SLM", p50: 88, p95: 152, calls: 436 },
    { stage: "Write projection", model: "Frontier LLM", kind: "LLM", p50: 1840, p95: 3120, calls: 205 },
  ],
};
