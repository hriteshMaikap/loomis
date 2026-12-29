import { useEffect } from "react";
import { Link, useParams } from "react-router";
import { useLooms } from "@/lib/looms";
import Loom from "@/pages/Loom";
import { useLoom } from "@/store/useLoom";

/**
 * Opens one loom at /loom/:id.
 * Until F3 moves the workspace to the backend, its contents still come from the demo project
 * of the same name. The id may also be a demo project's own id, for projects made in the browser.
 */
export default function OpenLoom() {
  const { id } = useParams();
  const result = useLooms();
  const { projects, projectId, setProject } = useLoom();
  const loom = result.status === "ready" ? result.looms.find((l) => String(l.id) === id) : undefined;
  const target = (projects.find((p) => p.id === id) ?? projects.find((p) => p.label === loom?.name))?.id;
  useEffect(() => { if (target) setProject(target); }, [target, setProject]);

  if (target) return target === projectId ? <Loom /> : null;
  if (result.status === "loading") return null;
  return (
    <div className="px-8 pt-8">
      <h1 className="head text-[30px] !tracking-[-0.03em]">{loom?.name ?? (result.status === "offline" ? "loomis can't reach its backend" : "There is no loom here")}</h1>
      {loom ? <p className="mt-2 text-ink-2">{loom.goal ? `${loom.goal}. ` : ""}Its workspace isn't ready yet.</p> : null}
      <Link to="/loom" className="btn btn-ghost mt-6">All looms</Link>
    </div>
  );
}
