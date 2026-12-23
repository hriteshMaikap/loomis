import { useEffect } from "react";
import { Aperture as ApertureIcon, Compass, FileText, Network, PenLine, Sparkles, Spline } from "lucide-react";
import { useNavigate } from "react-router";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandShortcut } from "@/components/ui/command";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { OUTPUT_MODES, STATE_IDS, cognitiveStates } from "@/data/mockData";
import type { OutputMode } from "@/data/types";
import { useLoom, useSelection } from "@/store/useLoom";
import { ModalityIcon } from "./strand";

export const ROUTES = [
  { to: "/loom", label: "Loom", hint: "What is converging", icon: Spline },
  { to: "/capture", label: "Capture", hint: "Add something new", icon: PenLine },
  { to: "/weave", label: "Weave", hint: "Select and synthesise", icon: ApertureIcon },
  { to: "/memory", label: "Memory", hint: "Graph, tiers, telemetry", icon: Network },
];

export function CommandPalette() {
  const { paletteOpen, setPalette, setState, setMode, stateId } = useLoom();
  const { all } = useSelection();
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
        <DialogDescription className="sr-only">Switch state, move between pages or find a strand.</DialogDescription>
        <Command className="bg-transparent [&_[cmdk-item]]:py-2.5">
          <CommandInput placeholder="Switch state, go somewhere, find a strand" />
          <CommandList className="max-h-[420px]">
            <CommandEmpty>Nothing matches. Try a strand title or a page name.</CommandEmpty>
            <CommandGroup heading="Switch state">
              {STATE_IDS.map((id) => (
                <CommandItem key={id} value={`state ${cognitiveStates[id].label} ${cognitiveStates[id].goal}`}
                  onSelect={run(() => { setState(id); if (location.pathname === "/") nav("/loom"); })}>
                  <ApertureIcon className={stateId === id ? "!text-gold" : ""} />
                  <span>{cognitiveStates[id].label}</span>
                  <span className="truncate text-ink-3">{cognitiveStates[id].goal}</span>
                  {stateId === id ? <CommandShortcut className="tracking-normal">active</CommandShortcut> : null}
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandGroup heading="Go to">
              {ROUTES.map((r) => (
                <CommandItem key={r.to} value={`go ${r.label} ${r.hint}`} onSelect={run(() => nav(r.to))}>
                  <r.icon /> {r.label} <span className="text-ink-3">{r.hint}</span>
                </CommandItem>
              ))}
              <CommandItem value="go landing page home" onSelect={run(() => nav("/"))}><Compass /> Landing page</CommandItem>
            </CommandGroup>
            <CommandGroup heading="Weave as">
              {(Object.keys(OUTPUT_MODES) as OutputMode[]).map((m) => (
                <CommandItem key={m} value={`weave ${OUTPUT_MODES[m].label}`} onSelect={run(() => { setMode(m); nav("/weave"); })}>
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
