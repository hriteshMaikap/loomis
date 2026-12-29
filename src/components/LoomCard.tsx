import { Link } from "react-router";
import { when, type LoomOverview } from "@/lib/looms";
import { LoomCloth } from "@/strands/LoomCloth";

export function LoomCard({ loom, onLight }: { loom: LoomOverview; onLight: (on: boolean) => void }) {
  const { id, name, goal, strand_count: count, last_activity: active } = loom;
  return (
    <Link to={`/loom/${id}`} onMouseEnter={() => onLight(true)} onMouseLeave={() => onLight(false)} onFocus={() => onLight(true)} onBlur={() => onLight(false)}
      className="group flex h-full flex-col overflow-hidden rounded-lg bg-[#0b0d14] ring-1 ring-hairline transition-shadow hover:ring-gold/60">
      <LoomCloth loom={loom} className="h-[210px] w-full shrink-0" />
      <div className="flex flex-1 flex-col px-5 pt-5 pb-4">
        <h2 className="head text-[21px] break-words text-ink">{name}</h2>
        <span className={goal ? "mt-1.5 text-[14.5px] break-words text-ink-2" : "mt-1.5 text-[14.5px] text-ink-3"}>{goal || "No goal yet"}</span>
        <span className="meta mt-auto flex justify-between gap-4 pt-5">
          <span>{count} {count === 1 ? "strand" : "strands"}</span>
          <time dateTime={active} title={new Date(active).toLocaleString()}>Active {when(active)}</time>
        </span>
      </div>
    </Link>
  );
}
