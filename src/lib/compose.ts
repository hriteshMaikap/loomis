/** Writes drafts: by the small local model when it is running, otherwise assembled from the strands. */
import type { Edge, OutputMode, Project, Projection, Strand } from "@/data/types";

const cite = (s: Strand) => `${s.claim.replace(/\s*\.$/, "")} [${s.id}].`;
const VERB = { supports: "supports", contradicts: "pushes against", extends: "builds on" } as const;

export function assemble(mode: OutputMode, project: Project, used: Strand[], edges: Edge[]): Projection {
  const by = new Map(used.map((s) => [s.id, s]));
  const links = edges.filter((e) => by.has(e.from) && by.has(e.to));
  const link = (e: Edge) => `${by.get(e.from)!.short} ${VERB[e.type]} ${by.get(e.to)!.short} [${e.from}] [${e.to}].`;
  const against = links.filter((e) => e.type === "contradicts");
  const questions = used.flatMap((s) => s.openQuestions.slice(0, 1).map((q) => `${q} [${s.id}]`)).slice(0, 4);
  const claims = used.slice(0, 5).map(cite);
  const sections: Projection["sections"] = {
    explain: [{ heading: "The main points", sentences: claims }, { heading: "How they relate", sentences: links.slice(0, 4).map(link) }],
    connect: [{ heading: "Links in your memory", sentences: links.slice(0, 6).map(link) }, { heading: "What each side says", sentences: claims }],
    challenge: [{ heading: "Where your sources disagree", sentences: against.map(link) }, { heading: "Still unanswered", sentences: questions }],
    architecture: [{ heading: "Principles from your sources", sentences: claims }, { heading: "Trade-offs to settle", sentences: [...against.map(link), ...questions.slice(0, 2)] }],
    plan: [{ heading: "Start from", sentences: claims.slice(0, 3) }, { heading: "Find out first", sentences: questions }],
  }[mode].filter((s) => s.sentences.length);
  return {
    title: `${{ explain: "Explaining", connect: "Connections in", challenge: "Weak spots in", architecture: "A design for", plan: "A plan for" }[mode]} ${project.label}`,
    thesis: project.problem || project.goal || project.label,
    sections,
    steps: questions.slice(0, 2).map((q) => ({ text: `Answer: ${q.replace(/\s*\[S-\d+\]/, "")}`, size: "Next" })),
  };
}

const ASK: Record<OutputMode, string> = {
  explain: "Explain the idea in plain language to the user, building from the simplest point.",
  connect: "Say what these sources mean together. Name the connection that is not obvious.",
  challenge: "Find the weakest claims and the places where sources conflict.",
  architecture: "Propose a design for the goal, with trade-offs.",
  plan: "Give a short plan, starting with one experiment.",
};

export function prompt(mode: OutputMode, project: Project, used: Strand[], question?: string) {
  return `You write for a person working on: ${project.goal || project.label}
Current problem: ${project.problem}
Limits: ${project.constraints.join("; ") || "none"}

Task: ${question ? `Answer this question: ${question}` : ASK[mode]}

Sources:
${used.map((s) => `${s.id} | ${s.title}: ${s.claim} ${s.summary.slice(0, 260)}`).join("\n")}

Write a short title, a one-sentence answer, two sections of two to four sentences each, and two concrete next steps.
For every sentence, first give the id of the source it comes from, then write the sentence from that source. Use "none" only for your own opinion.
Never copy a source sentence or start with its title. Say it in your own words, under 30 words, and tie it to the person's goal.
Do not put ids inside the text.`;
}

/** The shape the model must answer in, so every sentence has to name a source it was actually given. */
export const schema = (ids: string[]) => ({
  type: "object",
  properties: {
    title: { type: "string" },
    answer: { type: "string" },
    sections: {
      type: "array", minItems: 2, maxItems: 3,
      items: {
        type: "object",
        properties: {
          heading: { type: "string" },
          sentences: { type: "array", minItems: 2, maxItems: 4, items: { type: "object", properties: { source: { type: "string", enum: [...ids, "none"] }, text: { type: "string" } }, required: ["source", "text"] } },
        },
        required: ["heading", "sentences"],
      },
    },
    next_steps: { type: "array", minItems: 1, maxItems: 3, items: { type: "string" } },
  },
  required: ["title", "answer", "sections", "next_steps"],
});

interface Reply {
  title?: string;
  answer?: string;
  sections?: { heading?: string; sentences?: { source?: string; text?: string }[] }[];
  next_steps?: string[];
}

const tidy = (t = "") => t.replace(/\s*[[(]?\bS-\d+\b[\])]?/g, "").trim();

export function parse(text: string, allowed: string[]): Projection {
  const r: Reply = JSON.parse(text);
  const cited = (t: string, id?: string) => (id && allowed.includes(id) ? `${t.replace(/[.!?]$/, "")} [${id}].` : t);
  return {
    title: tidy(r.title) || "Draft",
    thesis: tidy(r.answer),
    sections: (r.sections ?? []).map((s) => ({ heading: tidy(s.heading), sentences: (s.sentences ?? []).filter((x) => tidy(x.text)).map((x) => cited(tidy(x.text), x.source)) })).filter((s) => s.sentences.length),
    steps: (r.next_steps ?? []).map((t) => ({ text: tidy(t), size: "Next" })).filter((x) => x.text),
  };
}

/** The strings finished so far in a half-written reply, for showing progress. */
export function partial(text: string) {
  const all = (key: string) => [...text.matchAll(new RegExp(`"${key}"\\s*:\\s*("(?:\\\\.|[^"\\\\])*")`, "g"))].map((m) => JSON.parse(m[1]) as string);
  return { title: all("title")[0] ?? "", lines: [...all("answer"), ...all("text")] };
}

export function toMarkdown(doc: Projection, used: Strand[]) {
  return [`# ${doc.title}`, doc.thesis, ...doc.sections.map((s) => `## ${s.heading}\n${s.sentences.join(" ")}`),
    doc.steps.length ? `## Next steps\n${doc.steps.map((s) => `- ${s.text}`).join("\n")}` : "",
    `## Sources\n${used.map((s) => `- [${s.id}] ${s.title} (${s.source})`).join("\n")}`].filter(Boolean).join("\n\n");
}
