/**
 * Pairs a loom in the backend with its workspace in the browser.
 * Only needed until F3 moves the workspace to the backend; then this file goes.
 */
import type { Project } from "@/data/types";
import type { LoomDetails, LoomOverview } from "@/lib/looms";

/** Linked by id. A workspace nobody has linked yet belongs to the oldest loom of the same name. */
export function workspaceOf(loom: LoomOverview, looms: LoomOverview[], projects: Project[]): Project | undefined {
  const linked = projects.find((p) => p.loomId === loom.id);
  if (linked) return linked;
  const oldest = looms.every((l) => l.name !== loom.name || l.id >= loom.id);
  return oldest ? projects.find((p) => p.loomId === undefined && p.label === loom.name) : undefined;
}

/** The loom an address means. Workspace ids still appear in links made inside the browser. */
export function loomAt(id: string | undefined, looms: LoomOverview[], projects: Project[]): LoomOverview | undefined {
  return looms.find((l) => String(l.id) === id) ?? looms.find((l) => workspaceOf(l, looms, projects)?.id === id);
}

/** The workspace, new if need be, holding what the backend says about its loom. */
export function withLoom(workspace: Project | undefined, loom: LoomDetails): Project {
  const start: Project = workspace ?? { id: `loom-${loom.id}`, label: "", mode: "building", goal: "", problem: "", constraints: [], seeds: [] };
  return { ...start, loomId: loom.id, label: loom.name, goal: loom.goal, problem: loom.problem, constraints: loom.limits };
}
