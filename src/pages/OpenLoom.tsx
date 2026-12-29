import { useEffect } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router";
import { ArchiveLoom, RestoreLoom } from "@/components/ArchiveLoom";
import { EditLoom } from "@/components/EditLoom";
import { LoomBar } from "@/components/LoomBar";
import { LoomsUnavailable } from "@/components/LoomStates";
import { useLoomDetails, useLooms } from "@/lib/looms";
import { loomIdAt, withLoom, workspaceOf } from "@/lib/workspace";
import Loom from "@/pages/Loom";
import Weave from "@/pages/Weave";
import { useLoom } from "@/store/useLoom";

/**
 * Opens one loom: its Weave workspace at /loom/:id, and its Overview at /loom/:id/overview. Its name, goal, problem and limits come from the backend.
 * Until F3, the rest of the workspace still lives in the browser.
 */
export default function OpenLoom() {
  const { id = "", view } = useParams();
  const nav = useNavigate();
  const list = useLooms();
  const { projects, projectId, setProject, saveProject, setArchived } = useLoom();
  const looms = list.result.status === "ready" ? list.result.looms : [];
  const loomId = list.result.status === "ready" ? loomIdAt(id, looms, projects) : undefined;
  const details = useLoomDetails(loomId);
  const loom = details.result.status === "ready" ? details.result.loom : undefined;
  const archived = !!loom?.archived_at;
  // A workspace from before the backend can still be read, but it has no loom to edit.
  const workspace = loom ? workspaceOf(loom, looms, projects) : loomId === undefined ? projects.find((p) => p.id === id) : undefined;

  useEffect(() => {
    if (loom && archived) {
      if (workspace && !workspace.archived) setArchived(loom.id, true);
      return;
    }
    if (workspace) setProject(workspace.id);
    if (!loom) return;
    const current = withLoom(workspace, loom);
    if (JSON.stringify(current) !== JSON.stringify({ ...workspace })) saveProject(current);
  }, [workspace, loom, archived, setProject, saveProject, setArchived]);

  const failed = list.result.status === "failed" ? { ...list, problem: list.result.problem } : details.result.status === "failed" ? { ...details, problem: details.result.problem } : null;
  if (list.result.status === "loading" || (loomId !== undefined && details.result.status === "loading")) return null;
  if (!failed && !archived) {
    if (workspace && workspace.id === projectId) {
      if (view && view !== "overview") return <Navigate to={`/loom/${id}`} replace />;
      return (
        <div className="flex h-full flex-col">
          <LoomBar address={`/loom/${id}`}>
            {loom ? (
              <>
                <ArchiveLoom loom={loom} onArchived={(filed) => { details.replace(filed); nav("/loom"); }} />
                <EditLoom loom={loom} others={looms.filter((l) => l.id !== loom.id)} onSaved={details.replace} />
              </>
            ) : null}
          </LoomBar>
          <div className="min-h-0 flex-1">{view ? <Loom /> : <Weave />}</div>
        </div>
      );
    }
    // The effect above is about to open this loom's workspace, or make it.
    if (loom || workspace) return null;
  }
  const missing = !failed || failed.problem === "missing";
  return (
    <div className="px-8 pt-8">
      <h1 className="head text-[30px] !tracking-[-0.03em]">{archived && loom ? loom.name : missing ? "There is no loom here" : "This loom can't be opened"}</h1>
      {archived && loom ? (
        <>
          <p className="mt-2 mb-5 text-ink-2">This loom is archived. Everything in it is kept.</p>
          <RestoreLoom loom={loom} onRestored={details.replace} />
        </>
      ) : null}
      {failed && !missing ? <LoomsUnavailable problem={failed.problem} onRetry={failed.retry} retrying={failed.retrying} /> : null}
      <Link to="/loom" className="btn btn-ghost mt-6">All looms</Link>
    </div>
  );
}
