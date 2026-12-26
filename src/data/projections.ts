import type { OutputMode, Projection } from "./types";

/** Hand-written drafts shown for the sample projects before a model has written one. */
export const projections: Record<string, Partial<Record<OutputMode, Projection>>> = {
  "context-engine": {
    connect: {
      title: "Five sources, one mechanism",
      thesis: "Long contexts fail, small models can judge relevance, and a written goal tells them what relevance means.",
      sections: [
        { heading: "Where they agree", sentences: [
          "Accuracy drops when the useful passage sits in the middle of a long context, so adding documents can make answers worse [S-03].",
          "LLMLingua shows a small model can decide what the large one skips [S-04], and your own note reaches the same view for whole claims [S-05].",
          "The memory thread applies that rule over time: what is not used should fade [S-12]." ] },
        { heading: "The missing link", sentences: [
          "None of the papers says what 'relevant' is relative to. Your note does: the goal is the query [S-06].",
          "With a goal in place, pruning, decay and budgeting become one decision made at different speeds [S-05] [S-09] [S-12]." ] },
        { heading: "An unexpected neighbour", sentences: [
          "Graph RAG's community summaries act as a cache of answers to goals nobody has stated yet [S-02]." ] },
      ],
      steps: [{ text: "Write the shared mechanism as one paragraph in the README", size: "20 min" }, { text: "Test the claim on ten past questions, with and without the goal", size: "2 h" }, { text: "Turn 'what is relevant to what?' into the pruner's prompt", size: "1 h" }],
    },
    architecture: {
      title: "State-aware context engine, version 1",
      thesis: "Select a small set of claims that serve the current goal, then let a small model write from them.",
      sections: [
        { heading: "Why less context", sentences: [
          "Models read the edges of a long prompt well and the middle poorly, so the engine optimises for a short prompt instead of full coverage [S-03].",
          "Evidence gets a fixed ceiling of 1,500 tokens, separate from instructions and state [S-09]." ] },
        { heading: "How selection works", sentences: [
          "The state reader turns the goal, constraints and open questions into the retrieval query [S-06].",
          "A graph walk gathers candidates, using community summaries as entry points for broad goals [S-02].",
          "A 1.5B pruner then returns keep or drop for each claim, with a one-line reason [S-05].",
          "This borrows LLMLingua's budget controller but works on claims, which stay readable and citable [S-04]." ] },
        { heading: "What happens afterwards", sentences: [
          "Cited strands regain strength and ignored ones keep fading, so the next walk starts from a better graph [S-12]." ] },
      ],
      steps: [{ text: "Define the state object: goal, constraints, open questions", size: "1 h" }, { text: "Build the claim pruner and log every drop with its reason", size: "1 day" }, { text: "Compare against top-k retrieval on 30 saved questions", size: "Half a day" }],
    },
    challenge: {
      title: "What would make this wrong",
      thesis: "The design rests on the pruner being right, and nothing in the evidence measures that yet.",
      sections: [
        { heading: "Weakest assumption", sentences: [
          "Your note assumes keep or drop is an easy decision for a 1.5B model, but gives no error rate [S-05].",
          "LLMLingua's results are for token compression, and may not carry over to dropping whole claims [S-04]." ] },
        { heading: "The evidence is older than the models", sentences: [
          "Position bias was measured at far longer lengths than your 1,500-token ceiling, so it may not be the reason short prompts win [S-03].",
          "A fixed ceiling also has no answer for a question that truly needs more evidence [S-09]." ] },
        { heading: "A quieter risk", sentences: [
          "If the goal goes stale, a goal-seeded engine will confidently select the wrong things [S-06].",
          "Decay makes that worse, because strands that were wrongly ignored also get weaker [S-12]." ] },
      ],
      steps: [{ text: "Label 100 keep or drop decisions by hand and score the pruner", size: "3 h" }, { text: "Measure wrong drops separately from wrong keeps", size: "1 h" }, { text: "Ask 'still working on this?' after seven quiet days", size: "2 h" }],
    },
    plan: {
      title: "Seven days to a working prototype",
      thesis: "Build the selection loop first and leave ingestion manual.",
      sections: [
        { heading: "Days 1 and 2: state", sentences: [
          "Write the state object by hand for one real project and use it as the query [S-06]." ] },
        { heading: "Days 3 to 5: pruner", sentences: [
          "Prompt a small model for keep or drop on each claim, with a 100 ms target [S-05].",
          "Hold evidence to 1,500 tokens from the first run so the limit shapes the design [S-09]." ] },
        { heading: "Days 6 and 7: proof", sentences: [
          "Run the same questions with full context and with woven context, and place the key passage mid-prompt to check for position effects [S-03].",
          "Leave decay and community summaries for version 2 [S-12] [S-02]." ] },
      ],
      steps: [{ text: "Pick the 30 evaluation questions", size: "Today" }, { text: "Hand-write three state objects", size: "Tomorrow" }, { text: "Book two hours to review pruner mistakes", size: "Day 5" }],
    },
  },
  "graph-memory": {
    connect: {
      title: "Retrieval and forgetting share a signal",
      thesis: "Graph quality and memory decay both depend on knowing which links were actually used.",
      sections: [
        { heading: "Two ways to use a graph", sentences: [
          "HippoRAG walks outward from the query's entities and finds multi-hop answers in one pass [S-01].",
          "Graph RAG summarises neighbourhoods ahead of time and reads those instead [S-02]." ] },
        { heading: "The shared weakness", sentences: [
          "Both need clean entities, and duplicate names break the paths first [S-10].",
          "Short notes fail earlier still, because they contain nothing to link [S-14]." ] },
        { heading: "What connects them to decay", sentences: [
          "Use is the evidence that a link is real, so the same counter can drive both decay and edge weight [S-12].",
          "Your three edge types give that counter something specific to count [S-07]." ] },
      ],
      steps: [{ text: "Log every edge a retrieval passes through", size: "2 h" }, { text: "Plot edge use against edge type", size: "1 h" }, { text: "Merge aliases for the 20 most common entities", size: "2 h" }],
    },
    architecture: {
      title: "A benchmark for memory that forgets",
      thesis: "Test extraction and decay on the same set of messy notes, because each one hides the other's failures.",
      sections: [
        { heading: "Corpus", sentences: [
          "Use 200 of your own notes. Short personal text is where graph indexes are reported to fail [S-14].",
          "Label aliases by hand first, since unresolved duplicates would hide every other result [S-10]." ] },
        { heading: "Retrieval arms", sentences: [
          "Compare Personalized PageRank [S-01] with community summaries [S-02] on the same graph.",
          "Restrict the graph to three edge types so differences come from traversal, not schema [S-07]." ] },
        { heading: "Decay arms", sentences: [
          "Run one time-based curve and one use-based curve, and restore strength on each citation [S-12]." ] },
      ],
      steps: [{ text: "Export 200 notes and freeze the set", size: "1 h" }, { text: "Write 40 questions, half of them multi-hop", size: "3 h" }, { text: "Build the four-arm runner", size: "1 day" }],
    },
    challenge: {
      title: "Maybe you do not need a graph",
      thesis: "The strongest evidence for graphs comes from data that looks nothing like yours.",
      sections: [
        { heading: "Mismatch", sentences: [
          "HippoRAG is evaluated on multi-hop question sets built from encyclopedic text, which is full of named entities [S-01].",
          "People who tried graph indexes on personal notes report large numbers of orphans [S-14]." ] },
        { heading: "Hidden cost", sentences: [
          "Community summaries go stale whenever a note arrives, and the rebuild cost is easy to overlook [S-02].",
          "Entity resolution is ongoing work, not a one-off cleanup [S-10]." ] },
        { heading: "What survives", sentences: [
          "Typed edges you add yourself are useful even with no traversal at all [S-07].",
          "Decay does not need a graph either. It only needs a last-used date [S-12]." ] },
      ],
      steps: [{ text: "Add a plain keyword baseline to the benchmark", size: "1 h" }, { text: "Count orphans in your existing notes", size: "30 min" }, { text: "Set the margin a graph must win by before you keep it", size: "15 min" }],
    },
    plan: {
      title: "Results by Friday",
      thesis: "Cut the benchmark to one corpus, two retrievers and two decay curves.",
      sections: [
        { heading: "Monday and Tuesday", sentences: [
          "Freeze the corpus and resolve aliases before running anything [S-10].",
          "Attach a project name to each short note to reduce orphans [S-14]." ] },
        { heading: "Wednesday", sentences: [
          "Run PageRank first. It needs no pre-written summaries [S-01].",
          "Add community summaries only if Wednesday ends early [S-02]." ] },
        { heading: "Thursday", sentences: [
          "Replay a month of usage through both decay curves [S-12].",
          "Report results by edge type, since contradictions may behave differently [S-07]." ] },
      ],
      steps: [{ text: "Export and freeze the notes", size: "Monday" }, { text: "Run the first retrieval arm", size: "Wednesday" }, { text: "Write one page of findings", size: "Friday" }],
    },
  },
  "side-project": {
    connect: {
      title: "The product is the selection",
      thesis: "Your notes keep describing one thing: a visible act of choosing.",
      sections: [
        { heading: "The recurring idea", sentences: [
          "The walk memo describes a camera that narrows onto what matters [S-16].",
          "The state note supplies what it narrows toward [S-06], and the pruning note explains how [S-05]." ] },
        { heading: "Why people would care", sentences: [
          "You reused 11 of 212 bookmarks, and all of them were saved during a live project [S-08].",
          "Storage was never the problem. The missing part was a reason at the moment of saving [S-08]." ] },
        { heading: "What it should feel like", sentences: [
          "Show what was chosen and why, so the choice stays open to argument [S-16].",
          "A budget makes the choice honest, because letting something in pushes something else out [S-09] [S-13]." ] },
      ],
      steps: [{ text: "Describe the product in one sentence without the word 'notes'", size: "15 min" }, { text: "Show the memo and the sentence to three people", size: "1 evening" }, { text: "Cut every feature that is not about selection", size: "1 h" }],
    },
    architecture: {
      title: "loomis, first version",
      thesis: "One loop: set a state, see what it selects, get a cited draft.",
      sections: [
        { heading: "The three stores", sentences: [
          "Follow the whiteboard: working state, episodic log and semantic graph [S-15].",
          "Knowledge returns to working state only when the goal changes, which keeps the screen quiet [S-15]." ] },
        { heading: "The loop", sentences: [
          "The active state is the query [S-06], and a small model prunes candidates claim by claim [S-05].",
          "Each request has a fixed budget set before retrieval [S-13], split between state and evidence [S-09]." ] },
        { heading: "The screen people remember", sentences: [
          "One thing is in focus at a time, and only what is in use is on screen [S-11].",
          "Anyone can add or remove a strand and watch the draft change [S-16].",
          "Capture asks for nothing. It records the active state as the reason [S-08]." ] },
      ],
      steps: [{ text: "Prototype the selection screen with mock data", size: "2 evenings" }, { text: "Write the state schema", size: "1 h" }, { text: "Choose the one import source for version 1", size: "30 min" }],
    },
    challenge: {
      title: "Reasons this might not get used",
      thesis: "loomis depends on people keeping a state up to date, and your own habits suggest they will not.",
      sections: [
        { heading: "The upkeep problem", sentences: [
          "A stale state selects the wrong strands, and nothing in the note says how to detect that [S-06].",
          "Your bookmark audit describes someone who saves quickly and does not return [S-08]." ] },
        { heading: "Trust", sentences: [
          "Showing what was left out helps only if people look at it [S-16].",
          "Dimming works up to a certain density, and a real library is far larger than sixteen strands [S-11]." ] },
        { heading: "Scope", sentences: [
          "Three memory tiers is a lot of machinery for one person's evenings [S-15].",
          "A fixed budget and a yes or no pruner may already deliver most of the value [S-05] [S-13]." ] },
      ],
      steps: [{ text: "Use a paper version of the state for one week", size: "1 week" }, { text: "Mock the screen with 300 strands", size: "1 evening" }, { text: "List what still works with one tier", size: "30 min" }],
    },
    plan: {
      title: "Four weeks of evenings",
      thesis: "Reach a demo that explains itself before writing any backend.",
      sections: [
        { heading: "Week 1: the screen", sentences: [
          "Build the selection view with mock strands, including add and remove [S-11] [S-16]." ] },
        { heading: "Week 2: the reason", sentences: [
          "Record the active state on every capture, then check whether reuse beats 11 in 212 [S-08].",
          "Use that state as the only query [S-06]." ] },
        { heading: "Weeks 3 and 4: the engine", sentences: [
          "Add the small-model pruner [S-05] with a hard token budget [S-13].",
          "Start with working state and an episodic log. The semantic graph can wait [S-15].",
          "Give each prompt section a ceiling before tuning anything [S-09]." ] },
      ],
      steps: [{ text: "Show the demo to five builders", size: "End of week 1" }, { text: "Import your own 212 bookmarks", size: "Week 2" }, { text: "Decide whether to continue", size: "End of week 4" }],
    },
  },
};
