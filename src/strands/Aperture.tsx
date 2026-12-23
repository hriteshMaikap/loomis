import { useId } from "react";
import { cn } from "@/lib/utils";

const ease = { transition: "r .45s cubic-bezier(.2,.8,.2,1)" };

/** Three thin dashed rings around a point. `open` widens the inner two. */
export function Aperture({ open = 0.5, className }: { open?: number; className?: string }) {
  const id = useId();
  return (
    <svg viewBox="-50 -50 100 100" className={cn("overflow-visible", className)} fill="none" aria-hidden>
      <defs>
        <radialGradient id={id}>
          <stop offset="0" stopColor="#F5C451" stopOpacity=".3" />
          <stop offset=".5" stopColor="#F5C451" stopOpacity=".1" />
          <stop offset="1" stopColor="#F5C451" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle r="66" fill={`url(#${id})`} />
      <circle r="44" className="ring-turn" stroke="#F5C451" strokeOpacity=".5" strokeWidth="1.1" pathLength="100" strokeDasharray="17 3 9 3 14 4" />
      <circle r={20 + open * 18} className="ring-turn-back" stroke="#F5C451" strokeOpacity=".8" strokeWidth="1.1" pathLength="100" strokeDasharray="21 4" style={ease} />
      <circle r={9 + open * 14} stroke="#F5C451" strokeOpacity=".45" strokeWidth="1" strokeDasharray="1.2 3.4" style={ease} />
      <circle r="2.2" fill="#FFF7DF" />
    </svg>
  );
}
