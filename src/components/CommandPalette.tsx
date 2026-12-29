import { useEffect } from "react";
import { Aperture as ApertureIcon, Compass, FileText, Network, PenLine, Sparkles, Spline } from "lucide-react";
import { useNavigate } from "react-router";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandShortcut } from "@/components/ui/command";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { MODE_OUTPUTS, OUTPUT_MODES } from "@/data/mockData";
import { useLoom, useSelection } from "@/store/useLoom";
import { ModalityIcon } from "./strand";

export const ROUTES = [
  { to: "/loom", label: "Looms", hint: "Everything you are working on", icon: Spline },
  { to: "/capture", label: "Capture", hint: "Add something new", icon: PenLine },
  { to: "/weave", label: "Weave", hint: "Synthesis Studio", icon: ApertureIcon },
  { to: "/memory", label: "Memory", hint: "Graph, tiers, activity", icon: Network },
];

export function CommandPalette() {
  const { paletteOpen, setPalette, projects, setProject, setOutput, reset } = useLoom();
  const { all, state } = useSelection();
  const nav = useNavigate();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPalette(!useLoom.getState().paletteOpen);
      }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [setPalette]);
  const run = (fn: () => void) => () => { setPalette(false); fn(); };

  return (
    <Dialog open={paletteOpen} onOpenChange={setPalette}>
      <DialogContent showCloseButton={false} className="top-[18%] max-w-[600px] translate-y-0 overflow-hidden border-hairline-2 bg-[#0b0d14] p-0 sm:max-w-[600px]">
        <DialogTitle className="sr-only">Command palette</DialogTitle>
        <DialogDescription className="sr-only">Switch project, move between pages or find a strand.</DialogDescription>
        <Command className="bg-transparent [&_[cmdk-item]]:py-2.5">
          <CommandInput placeholder="Switch project, go somewhere, find a strand" />
          <CommandList className="max-h-[420px]">
            <CommandEmpty>Nothing matches. Try a strand title or a page name.</CommandEmpty>
            <CommandGroup heading="Switch project">
              {projects.filter((p) => !p.archived).map((p) => (
                <CommandItem key={p.id} value={`project ${p.label} ${p.goal}`}
                  onSelect={run(() => { setProject(p.id); if (location.pathname === "/" || location.pathname.startsWith("/loom")) nav(`/loom/${p.id}`); })}>
                  <ApertureIcon className={state.id === p.id ? "!text-gold" : ""} />
                  <span>{p.label}</span>
                  <span className="truncate text-ink-3">{p.goal}</span>
                  {state.id === p.id ? <CommandShortcut className="tracking-normal">active</CommandShortcut> : null}
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandGroup heading="Go to">
              {ROUTES.map((r) => (
                <CommandItem key={r.to} value={`go ${r.label} ${r.hint}`} onSelect={run(() => nav(r.to))}>
                  <r.icon /> {r.label} <span className="text-ink-3">{r.hint}</span>
                </CommandItem>
              ))}
              <CommandItem value="reset demo data" onSelect={run(() => { reset(); nav("/loom"); })}><Compass /> Reset to sample data</CommandItem>
              <CommandItem value="go landing page home" onSelect={run(() => nav("/"))}><Compass /> Landing page</CommandItem>
            </CommandGroup>
            <CommandGroup heading="Write">
              {MODE_OUTPUTS[state.mode].map((m) => (
                <CommandItem key={m} value={`weave ${OUTPUT_MODES[m].label}`} onSelect={run(() => { setOutput(m); nav("/weave"); })}>
                  <Sparkles /> {OUTPUT_MODES[m].label}
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandGroup heading="Strands">
              {all.map((s) => (
                <CommandItem key={s.id} value={`${s.id} ${s.title}`} onSelect={run(() => nav(`/memory?strand=${s.id}`))}>
                  <ModalityIcon strand={s} /> <span className="truncate">{s.title}</span>
                  <CommandShortcut className="tracking-normal">{s.id}</CommandShortcut>
                </CommandItem>
              ))}
              <CommandItem value="all strands graph" onSelect={run(() => nav("/memory"))}><FileText /> See all in the graph</CommandItem>
            </CommandGroup>
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
