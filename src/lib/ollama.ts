/** Small models running on this computer through Ollama. Every caller has a fallback for when it is off. */
const BASE = "http://localhost:11434/api";

export interface Local { writer: string | null; embedder: string | null }

export async function detect(): Promise<Local> {
  try {
    const r = await fetch(`${BASE}/tags`, { signal: AbortSignal.timeout(2500) });
    const names: string[] = (await r.json()).models.map((m: { name: string }) => m.name);
    const chat = names.filter((n) => !/embed/i.test(n));
    // Prefer a general small model over a code one, and about 3B over tiny ones.
    const rank = (n: string) => (/coder|code/i.test(n) ? 10 : 0) + (/:(0\.\d|1b)/i.test(n) ? 5 : 0) + (/:(3|4)b/i.test(n) ? 0 : 1);
    return { writer: chat.sort((a, b) => rank(a) - rank(b))[0] ?? null, embedder: names.find((n) => /embed/i.test(n)) ?? null };
  } catch {
    return { writer: null, embedder: null };
  }
}

export async function embed(model: string, input: string[]): Promise<number[][]> {
  const r = await fetch(`${BASE}/embed`, { method: "POST", body: JSON.stringify({ model, input }), signal: AbortSignal.timeout(60_000) });
  if (!r.ok) throw new Error(`Embedding failed (${r.status})`);
  return (await r.json()).embeddings;
}

/** Streams a completion. `onText` receives everything written so far. */
export async function generate(model: string, prompt: string, opts: { format?: "json" | object; onText?: (t: string) => void; signal?: AbortSignal } = {}) {
  const r = await fetch(`${BASE}/generate`, {
    method: "POST",
    signal: opts.signal,
    body: JSON.stringify({ model, prompt, stream: true, format: opts.format, options: { temperature: 0.2, num_ctx: 4096, num_predict: 900 } }),
  });
  if (!r.ok || !r.body) throw new Error(`The local model did not answer (${r.status})`);
  const reader = r.body.pipeThrough(new TextDecoderStream()).getReader();
  let buf = "", out = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) return out;
    buf += value;
    const lines = buf.split("\n");
    buf = lines.pop()!;
    for (const l of lines) if (l.trim()) out += JSON.parse(l).response ?? "";
    opts.onText?.(out);
  }
}
