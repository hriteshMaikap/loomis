import { Check, ChevronDown, CircleHelp, Search } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Link, NavLink, useLocation, useNavigate, useOutlet } from "react-router";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { STATE_IDS, cognitiveStates } from "@/data/mockData";
import { cn } from "@/lib/utils";
import { Aperture } from "@/strands/Aperture";
import { useLoom, useOpenQuestions, useSelection } from "@/store/useLoom";
import { ROUTES } from "./CommandPalette";
import { Mark } from "./strand";

const isMac = /Mac/.test(navigator.userAgent);

function LensBar() {
  const { stateId, setState, setPalette } = useLoom();
  const { state, activated, pruned } = useSelection();
  const questions = useOpenQuestions();
  const nav = useNavigate();
  return (
    <header className="relative z-30 flex h-14 shrink-0 items-center gap-5 border-b border-hairline bg-[#090b11] px-6">
      <DropdownMenu>
        <DropdownMenuTrigger className="group -ml-2 flex items-center gap-3 rounded-lg py-1 pr-3 pl-2 transition-colors hover:bg-white/5">
          <Aperture open={0.4} className="size-7" />
          <span className="head text-[14px] text-ink">{state.label}</span>
          <ChevronDown className="size-3.5 text-ink-3 transition-transform group-data-[state=open]:rotate-180" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" sideOffset={8} className="w-[380px] border-hairline-2 bg-[#0b0d14] p-1.5">
          {STATE_IDS.map((id) => (
            <DropdownMenuItem key={id} onSelect={() => setState(id)} className="items-start gap-3 px-3 py-3">
              <Check className={cn("mt-0.5 !text-gold", id !== stateId && "invisible")} />
              <span>
                <span className="head block text-[14px]">{cognitiveStates[id].label}</span>
                <span className="mt-0.5 block text-[13px] text-ink-2">{cognitiveStates[id].goal}</span>
              </span>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <p className="min-w-0 flex-1 truncate text-[13px] text-ink-2">{state.goal}</p>
      <span className="meta">{activated.length} lit / {pruned.length} pruned</span>
      <button type="button" onClick={() => nav("/loom#questions")} className="meta flex items-center gap-1.5 rounded-md px-2 py-1 transition-colors hover:bg-white/5 hover:text-ink">
        <CircleHelp className="size-3.5" /> {questions.length} open questions
      </button>
      <button type="button" onClick={() => setPalette(true)} className="flex h-8 items-center gap-2 rounded-md border border-hairline-2 bg-black/20 pr-1.5 pl-3 text-[13px] text-ink-2 transition-colors hover:border-slate-400/50 hover:text-ink">
        <Search className="size-3.5" /> Search
        <kbd className="font-sans meta ml-3 rounded border border-hairline bg-white/5 px-1.5">{isMac ? "⌘" : "Ctrl "}K</kbd>
      </button>
    </header>
  );
}

export function Shell() {
  const { pathname } = useLocation();
  const outlet = useOutlet();
  return (
    <div className="flex h-dvh overflow-hidden">
      <nav aria-label="Workspace" className="z-40 flex w-[84px] shrink-0 flex-col items-center gap-1 border-r border-hairline bg-[#0b0d14] py-3">
        <Link to="/" aria-label="loomis landing page" className="mb-5 rounded-md p-1.5"><Mark /></Link>
        {ROUTES.map((r) => (
          <NavLink key={r.to} to={r.to} className={({ isActive }) => cn("relative flex w-full flex-col items-center gap-1.5 py-3 text-[11.5px] font-medium transition-colors", isActive ? "text-ink" : "text-ink-3 hover:text-ink")}>
            {({ isActive }) => (
              <>
                {isActive ? <motion.span layoutId="nav" className="absolute inset-y-2 left-0 w-[2px] rounded-full bg-gold" /> : null}
                <r.icon className={cn("size-5", isActive && "text-gold")} strokeWidth={1.6} />
                {r.label}
              </>
            )}
          </NavLink>
        ))}
      </nav>
      <div className="flex min-w-0 flex-1 flex-col">
        <LensBar />
        <AnimatePresence mode="wait" initial={false}>
          <motion.main key={pathname} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.14 }} className="relative min-h-0 flex-1">
            {outlet}
          </motion.main>
        </AnimatePresence>
      </div>
    </div>
  );
}
