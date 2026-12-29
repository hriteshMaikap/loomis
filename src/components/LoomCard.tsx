import { Link } from "react-router";
import { when, type LoomOverview } from "@/lib/looms";

const MOST_THREADS = 40;

/** One thread per strand, so a fuller loom looks fuller. */
function Threads({ count }: { count: number }) {
  return (
    <svg aria-hidden className="h-10 w-full stroke-ink-3 transition-colors group-hover:stroke-gold">
      {Array.from({ length: Math.min(count, MOST_THREADS) }, (_, i) => <line key={i} x1={i * 8 + 1} x2={i * 8 + 1} y1="0" y2="100%" />)}
    </svg>
  );
}

export function LoomCard({ loom }: { loom: LoomOverview }) {
  const { id, name, goal, strand_count: count, last_activity: active } = loom;
  return (
    <Link to={`/loom/${id}`} className="panel group flex h-full flex-col px-5 pt-5 pb-4 transition-colors hover:border-hairline-2 hover:bg-[#0f121b]">
      <Threads count={count} />
      <h2 className="head mt-5 text-[18px] break-words text-ink">{name}</h2>
      <p className={goal ? "mt-1.5 text-[14px] break-words text-ink-2" : "mt-1.5 text-[14px] text-ink-3"}>{goal || "No goal yet"}</p>
      <p className="meta mt-auto flex justify-between gap-4 pt-6">
        <span>{count} {count === 1 ? "strand" : "strands"}</span>
        <time dateTime={active} title={new Date(active).toLocaleString()}>Active {when(active)}</time>
      </p>
    </Link>
  );
}
