import { ModalityIcon } from "@/components/strand";
import { OUTPUT_MODES } from "@/data/mockData";
import type { OutputMode } from "@/data/types";
import { useLoom, useSelection } from "@/store/useLoom";

/** Only things that really happened in this browser. */
export function Telemetry() {
  const { drafts, verdicts, captured, projects, local, useModel } = useLoom();
  const { woven, candidate, reduction, activated, selectMs, state } = useSelection();
  const written = Object.entries(drafts).sort((a, b) => b[1].at - a[1].at);
  const count = (v: string) => Object.values(verdicts).filter((x) => x === v).length;
  const stat = (big: string, note: string) => <div key={note}><p className="text-[36px] leading-none font-semibold">{big}</p><p className="mt-2 text-[13px] text-ink-2">{note}</p></div>;
  return (
    <div className="h-full overflow-y-auto px-8 pt-20 pb-10">
      <div className="mx-auto max-w-[1000px] space-y-4">
        <section className="panel p-6">
          <h2 className="text-[16px] font-semibold">Context for {state.label}, now</h2>
          <div className="mt-5 grid grid-cols-4 gap-6">
            {stat(String(activated.length), "strands in context")}
            {stat(`${reduction}%`, `fewer tokens than sending everything retrieved (${woven.toLocaleString()} of ${candidate.toLocaleString()}, estimated)`)}
            {stat(`${selectMs} ms`, "to select")}
            {stat(String(captured.length), "strands you captured")}
          </div>
        </section>
        <section className="panel p-6">
          <h2 className="text-[16px] font-semibold">Models</h2>
          <p className="mt-2 text-[14px] text-ink-2">{local.writer ? `${local.writer} ${useModel ? "reads captures and writes drafts" : "is switched off"}.` : "No local writing model found. Captures use a keyword reader and drafts are samples or assembled."} {local.embedder ? `${local.embedder} compares meaning.` : "Matching is by shared words."}</p>
        </section>
        <section className="panel p-6">
          <h2 className="text-[16px] font-semibold">Your feedback</h2>
          <div className="mt-5 grid grid-cols-3 gap-6">{stat(String(count("kept")), "sentences kept")}{stat(String(count("corrected")), "corrected")}{stat(String(count("rejected")), "rejected")}</div>
        </section>
        <section className="panel p-6">
          <h2 className="text-[16px] font-semibold">Drafts</h2>
          <ul className="mt-2">
            {written.map(([key, d]) => {
              const [pid, out] = key.split(":");
              return <li key={key} className="flex items-baseline gap-4 border-t border-hairline py-2.5 text-[13.5px]"><span className="min-w-0 flex-1 truncate text-ink">{d.doc.title}</span><span className="text-ink-3">{projects.find((p) => p.id === pid)?.label}, {OUTPUT_MODES[out as OutputMode].label}</span><span className="meta">{d.by === "model" ? `${d.model}, ${(d.writeMs / 1000).toFixed(1)} s` : "no model"}</span></li>;
            })}
          </ul>
          {!written.length ? <p className="mt-1 text-[13px] text-ink-2">Nothing written yet. Use Write in the Synthesis Studio.</p> : null}
        </section>
        {captured.length ? (
          <section className="panel p-6">
            <h2 className="text-[16px] font-semibold">Captured</h2>
            <ul className="mt-2">{[...captured].reverse().map((s) => <li key={s.id} className="flex items-center gap-3 border-t border-hairline py-2.5 text-[13.5px]"><ModalityIcon strand={s} /><span className="min-w-0 flex-1 truncate text-ink">{s.title}</span><span className="meta">{s.id}</span></li>)}</ul>
          </section>
        ) : null}
      </div>
    </div>
  );
}
