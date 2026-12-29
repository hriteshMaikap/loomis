import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { Link, NavLink } from "react-router";
import { cn } from "@/lib/utils";

const tab = ({ isActive }: { isActive: boolean }) => cn("flex h-full items-center border-b-2 px-1 text-[13.5px] font-medium transition-colors", isActive ? "border-gold text-ink" : "border-transparent text-ink-3 hover:text-ink");

/** The bar on top of an open loom: the way back, its two views, and what can be done to it. */
export function LoomBar({ address, children }: { address: string; children?: ReactNode }) {
  return (
    <div className="flex h-12 shrink-0 items-center gap-6 border-b border-hairline px-6">
      <Link to="/loom" className="flex items-center gap-1.5 text-[13px] text-ink-2 transition-colors hover:text-ink"><ArrowLeft className="size-3.5" />All looms</Link>
      <nav aria-label="Loom views" className="flex h-full gap-5">
        <NavLink end to={address} className={tab}>Weave</NavLink>
        <NavLink to={`${address}/overview`} className={tab}>Overview</NavLink>
      </nav>
      <div className="ml-auto flex items-center gap-2">{children}</div>
    </div>
  );
}
