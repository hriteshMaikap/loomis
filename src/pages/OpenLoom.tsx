import { useEffect } from "react";
import { Link, useParams } from "react-router";
import { EditLoom } from "@/components/EditLoom";
import { LoomsUnavailable } from "@/components/LoomStates";
import { useLoomDetails, useLooms } from "@/lib/looms";
import { loomAt, withLoom, workspaceOf } from "@/lib/workspace";
import Loom from "@/pages/Loom";
import { useLoom } from "@/store/useLoom";

/**
 * Opens one loom at /loom/:id. Its name, goal, problem and limits come from the backend.
 * Until F3, the rest of the workspace still lives in the browser.
 */
export default function OpenLoom() {
  const { id } = useParams();
  const list = useLooms();
  const { projects, projectId, setProject, saveProject } = useLoom();
  const looms = list.result.status === "ready" ? list.result.looms : [];
  const loom = loomAt(id, looms, projects);
  const details = useLoomDetails(loom?.id);
  const saved = details.result.status === "ready" ? details.result.loom : undefined;
  // A workspace from before the backend can still be read, but it has no loom to edit.
  const workspace = loom ? workspaceOf(loom, looms, projects) : projects.find((p) => p.id === id);

  useEffect(() => {
    if (workspace) setProject(workspace.id);
    if (!saved) return;
    const current = withLoom(workspace, saved);
    if (JSON.stringify(current) !== JSON.stringify({ ...workspace })) saveProject(current);
  }, [workspace, saved, setProject, saveProject]);

  const failed = list.result.status === "failed" ? { ...list, problem: list.result.problem } : details.result.status === "failed" ? { ...details, problem: details.result.problem } : null;
  const waiting = list.result.status === "loading" || (loom && details.result.status === "loading");
  if (waiting) return null;
  if (!failed && workspace) {
    if (workspace.id !== projectId) return null;
    return <Loom action={saved ? <EditLoom loom={saved} others={looms.filter((l) => l.id !== saved.id)} onSaved={details.replace} /> : null} />;
  }
  // The effect above is about to make this loom's workspace.
  if (saved) return null;
  return (
    <div className="px-8 pt-8">
      <h1 className="head text-[30px] !tracking-[-0.03em]">{failed ? "This loom can't be opened" : "There is no loom here"}</h1>
      {failed ? <LoomsUnavailable problem={failed.problem} onRetry={failed.retry} retrying={failed.retrying} /> : null}
      <Link to="/loom" className="btn btn-ghost mt-6">All looms</Link>
    </div>
  );
}
