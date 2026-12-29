import { useCallback, useEffect, useState } from "react";
import type { Modality } from "@/data/types";

/** One loom as the backend lists it. Matches LoomOverview in the backend. */
export interface LoomOverview {
  id: number;
  name: string;
  goal: string;
  strand_count: number;
  last_activity: string;
  /** The newest strands, enough to draw the loom. */
  threads: { strand_id: number; kind: Modality }[];
}

/** What is stopping the looms from loading. */
export type Problem = "backend" | "database" | "unknown";
export type Looms = { status: "loading" } | { status: "failed"; problem: Problem } | { status: "ready"; looms: LoomOverview[] };

async function fetchLooms(signal: AbortSignal): Promise<Looms> {
  let reply: Response;
  try {
    reply = await fetch("/api/looms", { signal });
  } catch {
    return { status: "failed", problem: "backend" };
  }
  // 502 comes from the web server when nothing answers behind it; 503 from the backend itself.
  if (!reply.ok) return { status: "failed", problem: reply.status === 502 ? "backend" : reply.status === 503 ? "database" : "unknown" };
  return { status: "ready", looms: (await reply.json()) as LoomOverview[] };
}

/** Every loom, most recently active first. While retrying, the last result stays on screen. */
export function useLooms() {
  const [result, setResult] = useState<Looms>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [retrying, setRetrying] = useState(false);
  useEffect(() => {
    const request = new AbortController();
    void fetchLooms(request.signal).then((next) => {
      if (request.signal.aborted) return;
      setResult(next);
      setRetrying(false);
    });
    return () => request.abort();
  }, [attempt]);
  const retry = useCallback(() => { setRetrying(true); setAttempt((n) => n + 1); }, []);
  return { result, retry, retrying };
}

const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
const calendar = new Intl.DateTimeFormat("en", { day: "numeric", month: "short", year: "numeric" });
const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/** "today", "yesterday", "3 days ago", then the date after a month. Counts calendar days. */
export function when(iso: string, now = new Date()): string {
  const then = new Date(iso);
  const days = Math.round((midnight(now) - midnight(then)) / 86_400_000);
  return days > 30 ? `on ${calendar.format(then)}` : relative.format(-Math.max(0, days), "day");
}
