/**
 * Pairs a loom in the backend with its workspace in the browser.
 * Only needed until F3 moves the workspace to the backend; then this file goes.
 */
import type { Project } from "@/data/types";
import type { LoomDetails, LoomOverview } from "@/lib/looms";

type Named = Pick<LoomOverview, "id" | "name">;

/** Linked by id. A workspace nobody has linked yet belongs to the oldest loom of the same name. */
export function workspaceOf(loom: Named, looms: Named[], projects: Project[]): Project | undefined {
  const linked = projects.find((p) => p.loomId === loom.id);
  if (linked) return linked;
  const oldest = looms.every((l) => l.name !== loom.name || l.id >= loom.id);
  return oldest ? projects.find((p) => p.loomId === undefined && p.label === loom.name) : undefined;
}

/** Where a workspace is opened: by its loom's id, once it has one. */
export const addressOf = (p: Project) => `/loom/${p.loomId ?? p.id}`;

/** The loom an address means. Workspace ids still appear in links made inside the browser. */
export function loomIdAt(address: string, looms: Named[], projects: Project[]): number | undefined {
  if (/^\d{1,15}$/.test(address)) return Number(address);
  return projects.find((p) => p.id === address)?.loomId ?? looms.find((l) => workspaceOf(l, looms, projects)?.id === address)?.id;
}

/** The workspace, new if need be, holding what the backend says about its loom. */
export function withLoom(workspace: Project | undefined, loom: LoomDetails): Project {
  const start: Project = workspace ?? { id: `loom-${loom.id}`, label: "", mode: "building", goal: "", problem: "", constraints: [], seeds: [] };
  return { ...start, loomId: loom.id, archived: loom.archived_at !== null, label: loom.name, goal: loom.goal, problem: loom.problem, constraints: loom.limits };
}
