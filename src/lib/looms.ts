import { useCallback, useEffect, useMemo, useState } from "react";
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

/** One loom in full. Matches LoomDetails in the backend. */
export interface LoomDetails {
  id: number;
  name: string;
  goal: string;
  problem: string;
  limits: string[];
  archived_at: string | null;
}
export type LoomEdit = Partial<Pick<LoomDetails, "name" | "goal" | "problem" | "limits">>;

/** What is stopping the looms from loading. */
export type Problem = "backend" | "database" | "missing" | "unknown";
type Reply<T> = { ok: true; data: T } | { ok: false; problem: Problem };
export type OneLoom = { status: "loading" } | { status: "failed"; problem: Problem } | { status: "ready"; loom: LoomDetails };
export type Looms = { status: "loading" } | { status: "failed"; problem: Problem } | { status: "ready"; looms: LoomOverview[] };

/** 502 comes from the web server when nothing answers behind it; 503 from the backend itself. */
const problemIn = (reply: Response): Problem => (reply.status === 502 ? "backend" : reply.status === 503 ? "database" : reply.status === 404 ? "missing" : "unknown");

/** Asks the backend for something, or says what went wrong. */
async function call<T>(path: string, init?: RequestInit): Promise<Reply<T>> {
  let reply: Response;
  try {
    reply = await fetch(`/api/looms${path}`, init);
  } catch {
    return { ok: false, problem: "backend" };
  }
  return reply.ok ? { ok: true, data: (await reply.json()) as T } : { ok: false, problem: problemIn(reply) };
}

const send = <T,>(method: "POST" | "PATCH", path: string, body: unknown) =>
  call<T>(path, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

export const createLoom = (name: string, goal: string) => send<LoomDetails>("POST", "", { name, goal });
export const archiveLoom = (id: number) => call<LoomDetails>(`/${id}/archive`, { method: "PUT" });
export const restoreLoom = (id: number) => call<LoomDetails>(`/${id}/archive`, { method: "DELETE" });
export const editLoom = (id: number, edit: LoomEdit) => send<LoomDetails>("PATCH", `/${id}`, edit);

/** Loads one address and can load it again. While retrying, the last result stays on screen. */
function useLoaded<T>(path: string | null) {
  const [result, setResult] = useState<{ path: string; reply: Reply<T> } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [retrying, setRetrying] = useState(false);
  useEffect(() => {
    if (path === null) return;
    const request = new AbortController();
    void call<T>(path, { signal: request.signal }).then((reply) => {
      if (request.signal.aborted) return;
      setResult({ path, reply });
      setRetrying(false);
    });
    return () => request.abort();
  }, [path, attempt]);
  const retry = useCallback(() => { setRetrying(true); setAttempt((n) => n + 1); }, []);
  const replace = useCallback((data: T) => { if (path !== null) setResult({ path, reply: { ok: true, data } }); }, [path]);
  // An answer for another address is not an answer for this one.
  return { reply: result?.path === path ? result.reply : null, retry, retrying, replace };
}

/** The looms in use, or the archived ones, most recently active first. */
export function useLooms(which: "in use" | "archived" = "in use") {
  const { reply, retry, retrying } = useLoaded<LoomOverview[]>(which === "archived" ? "?archived=true" : "");
  const result = useMemo<Looms>(() => (!reply ? { status: "loading" } : reply.ok ? { status: "ready", looms: reply.data } : { status: "failed", problem: reply.problem }), [reply]);
  return { result, retry, retrying };
}

/** One loom with everything that can be edited. `replace` puts a saved version on screen. */
export function useLoomDetails(id: number | undefined) {
  const { reply, retry, retrying, replace } = useLoaded<LoomDetails>(id === undefined ? null : `/${id}`);
  const result = useMemo<OneLoom>(() => (!reply ? { status: "loading" } : reply.ok ? { status: "ready", loom: reply.data } : { status: "failed", problem: reply.problem }), [reply]);
  return { result, retry, retrying, replace };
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
