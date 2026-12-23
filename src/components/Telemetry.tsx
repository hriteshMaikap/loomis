import { useState } from "react";
import { telemetry } from "@/data/mockData";
import { useSize } from "@/lib/hooks";
import { cn } from "@/lib/utils";
import { useSelection } from "@/store/useLoom";

const KIND = { SLM: { label: "Small model", color: "#38A5DB" }, GRAPH: { label: "Graph walk", color: "#C95FB4" }, LLM: { label: "Frontier LLM", color: "#C98A1B" } } as const;

function CompressionChart() {
  const [ref, { w }] = useSize<HTMLDivElement>();
  const [at, setAt] = useState<number | null>(null);
  const data = telemetry.compression, H = 220, L = 40, R = 48, T = 14, B = 28;
  const x = (i: number) => L + ((w - L - R) * i) / (data.length - 1);
  const y = (v: number) => T + ((100 - v) / 50) * (H - T - B);
  const d = data.map((p, i) => `${i ? "L" : "M"}${x(i)} ${y(p.pct)}`).join("");
  const last = data.length - 1;
  return (
    <div ref={ref} className="relative mt-4" onMouseLeave={() => setAt(null)} onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setAt(Math.max(0, Math.min(last, Math.round(((e.clientX - r.left - L) / (w - L - R)) * last)))); }}>
      <svg width="100%" height={H} role="img" aria-label={`Average context compression by week, from ${data[0].pct}% to ${data[last].pct}%`}>
        {[50, 75, 100].map((v) => <g key={v}><line x1={L} x2={w - R} y1={y(v)} y2={y(v)} stroke="rgba(148,163,184,.14)" /><text x={L - 8} y={y(v) + 4} textAnchor="end" fontSize="11.5" fill="#8A90A6">{v}%</text></g>)}
        {data.map((p, i) => (i % 2 ? null : <text key={p.week} x={x(i)} y={H - 6} textAnchor="middle" fontSize="11.5" fill="#8A90A6">{p.week}</text>))}
        {at !== null ? <line x1={x(at)} x2={x(at)} y1={T} y2={H - B} stroke="rgba(230,232,240,.35)" /> : null}
        <path d={d} fill="none" stroke="#38A5DB" strokeWidth="2" strokeLinejoin="round" />
        <circle cx={x(at ?? last)} cy={y(data[at ?? last].pct)} r="4.5" fill="#7DD3FC" stroke="#0B0E18" strokeWidth="2" />
        {at === null ? <text x={x(last) + 10} y={y(data[last].pct) + 4} fontSize="13" fontWeight="600" fill="#E6E8F0">{data[last].pct}%</text> : null}
      </svg>
      {at !== null ? <div className="pointer-events-none absolute top-0 -translate-x-1/2 rounded-md border border-hairline-2 bg-[#0B0E18] px-2.5 py-1 text-[12.5px] whitespace-nowrap" style={{ left: Math.min(w - 70, Math.max(70, x(at))) }}><span className="font-semibold text-ink">{data[at].pct}%</span> <span className="text-ink-2">week of {data[at].week}</span></div> : null}
    </div>
  );
}

export function Telemetry() {
  const { woven, candidate, reduction } = useSelection();
  const { routing, stages, compression } = telemetry;
  const avg = Math.round(compression.reduce((n, c) => n + c.pct, 0) / compression.length);
  const max = Math.max(...stages.map((s) => s.p50));
  const [hot, setHot] = useState<string | null>(null);
  return (
    <div className="h-full overflow-y-auto px-8 pt-20 pb-10">
      <div className="mx-auto grid max-w-[1240px] grid-cols-12 gap-4">
        <section className="panel col-span-7 p-6">
          <h2 className="text-[16px] font-semibold">Routing share</h2>
          <p className="mt-1 text-ink-2">Share of {routing.calls.toLocaleString()} model calls in the last 30 days.</p>
          <div className="mt-6 space-y-4">
            {([["SLM", routing.slm], ["LLM", routing.llm]] as const).map(([k, v]) => (
              <div key={k} title={`${KIND[k].label}: about ${Math.round((routing.calls * v) / 100).toLocaleString()} calls`} className="grid grid-cols-[110px_1fr_52px] items-center gap-4 text-[13.5px]">
                <span>{KIND[k].label}</span>
                <span className="h-4"><span className="block h-full rounded-r-[4px] transition-[filter] hover:brightness-125" style={{ width: `${v}%`, background: KIND[k].color }} /></span>
                <span className="text-right text-[17px] font-semibold tabular-nums">{v}%</span>
              </div>
            ))}
          </div>
        </section>
        <section className="panel col-span-5 flex flex-col p-6">
          <h2 className="text-[16px] font-semibold">This selection</h2>
          <p className="mt-1 text-ink-2">Live from the current state and your pins.</p>
          <div className="mt-auto grid grid-cols-2 gap-6 pt-6">
            <div><p className="text-[40px] leading-none font-semibold text-gold">{reduction}%</p><p className="mt-2 text-[13px] text-ink-2">fewer tokens, {woven.toLocaleString()} instead of {candidate.toLocaleString()}</p></div>
            <div><p className="text-[40px] leading-none font-semibold">{avg}%</p><p className="mt-2 text-[13px] text-ink-2">average compression over eight weeks</p></div>
          </div>
        </section>
        <section className="panel col-span-5 p-6">
          <h2 className="text-[16px] font-semibold">Context compression by week</h2>
          <CompressionChart />
        </section>
        <section className="panel col-span-7 p-6">
          <h2 className="text-[16px] font-semibold">Latency by stage</h2>
          <table className="mt-4 w-full text-[13.5px]">
            <thead><tr className="text-left text-[12.5px] text-ink-3 [&>th]:pb-2 [&>th]:font-medium"><th>Stage</th><th>Runs on</th><th className="w-[26%]">Median</th><th className="text-right">p50</th><th className="text-right">p95</th><th className="text-right">Calls</th></tr></thead>
            <tbody>
              {stages.map((s) => (
                <tr key={s.stage} onMouseEnter={() => setHot(s.stage)} onMouseLeave={() => setHot(null)} className={cn("border-t border-hairline transition-colors [&>td]:py-3", hot === s.stage && "bg-white/[.04]")}>
                  <td className="font-medium text-ink">{s.stage}</td>
                  <td className="text-ink-2" title={s.model}>{KIND[s.kind as keyof typeof KIND].label}</td>
                  <td><span className="block h-2 rounded-r-[4px]" style={{ width: `max(2px, ${(s.p50 / max) * 100}%)`, background: KIND[s.kind as keyof typeof KIND].color }} /></td>
                  <td className="meta text-right !text-ink">{s.p50.toLocaleString()}ms</td><td className="meta text-right">{s.p95.toLocaleString()}ms</td><td className="meta text-right">{s.calls}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
}
