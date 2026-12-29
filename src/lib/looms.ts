import { useEffect, useState } from "react";

/** One loom as the backend lists it. Matches LoomOverview in the backend. */
export interface LoomOverview {
  id: number;
  name: string;
  goal: string;
  strand_count: number;
  last_activity: string;
}

export type Looms = { status: "loading" } | { status: "offline" } | { status: "ready"; looms: LoomOverview[] };

/** Every loom, most recently active first. */
export function useLooms(): Looms {
  const [result, setResult] = useState<Looms>({ status: "loading" });
  useEffect(() => {
    const request = new AbortController();
    fetch("/api/looms", { signal: request.signal })
      .then((r) => (r.ok ? (r.json() as Promise<LoomOverview[]>) : Promise.reject(new Error(`${r.status}`))))
      .then((looms) => setResult({ status: "ready", looms }))
      .catch(() => { if (!request.signal.aborted) setResult({ status: "offline" }); });
    return () => request.abort();
  }, []);
  return result;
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
