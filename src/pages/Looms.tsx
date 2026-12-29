import { LoomCard } from "@/components/LoomCard";
import { useLooms } from "@/lib/looms";

export default function Looms() {
  const result = useLooms();
  return (
    <div className="h-full overflow-y-auto px-8 pt-8 pb-12">
      <h1 className="head text-[30px] !tracking-[-0.03em]">Your looms</h1>
      {result.status === "loading" ? <p className="mt-6 text-ink-2">Loading your looms</p> : null}
      {result.status === "offline" ? <p className="mt-6 text-ink-2">loomis can't reach its backend.</p> : null}
      {result.status === "ready" ? (
        result.looms.length ? (
          <ul className="mt-6 grid grid-cols-3 gap-4 min-[1800px]:grid-cols-4">
            {result.looms.map((loom) => <li key={loom.id}><LoomCard loom={loom} /></li>)}
          </ul>
        ) : <p className="mt-6 text-ink-2">You have no looms yet.</p>
      ) : null}
    </div>
  );
}
