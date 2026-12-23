# loomis: technical guide

A frontend-only, desktop-first prototype of a state-aware context platform: save sources, declare what you are working on, and get a cited output built from only the relevant ones. There is no backend, auth, model call or persistence. Refreshing the page resets everything.

## Run it

    npm install
    npm run dev       # development, http://localhost:5173
    npm run build     # typecheck + production build into dist/
    npm run preview   # serve dist/, http://localhost:4173

## Stack

| Concern | Choice |
|---|---|
| Framework, build | React 19, Vite 8, TypeScript 7 |
| Routing | react-router 8 |
| State | zustand 5 |
| Styling | Tailwind CSS 4 (tokens in `src/index.css`, no config file) |
| Components | shadcn on `radix-ui`, `cmdk` (palette), `sonner` (toasts), `lucide-react` (icons) |
| Animation | `motion`, plus CSS keyframes for the strands and rings |
| Graphics | Hand-written SVG. No canvas, WebGL or chart library |
| Font | TeX Gyre Heros (open Helvetica, GUST licence), bundled in `src/fonts/` |

`@/` is an alias for `src/`.

## Source map

    src/
      main.tsx, App.tsx     entry, routes, global providers
      pages/                Landing, Loom, Capture, Weave, Memory
      components/           Shell, CommandPalette, Converge, MemoryGraph,
                            MemoryTiers, Telemetry, strand (shared bits), ui/ (shadcn)
      strands/              geometry.ts, Strands.tsx, Aperture.tsx
      store/useLoom.ts      all shared state and selection logic
      data/                 types.ts, mockData.ts, projections.ts
      lib/                  extract.ts (mock extractor), hooks.ts (useSize), utils.ts (cn)
    index.html              loading splash (inline SVG and CSS)

## Routing and shell

`/` is standalone. `/loom`, `/capture`, `/weave` and `/memory` render inside `Shell`: an 84px sidebar plus a top bar with the state switcher, goal, lit/pruned counts, open-question count and search. Unknown paths redirect to `/`. `CommandPalette` (Ctrl/Cmd+K) is mounted globally and can switch state, navigate, choose an output mode or jump to a strand.

Deep links: `/memory?strand=S-05` opens that strand's inspector, and `/loom#questions` scrolls to the open questions.

## Domain model (`data/types.ts`)

- **Strand**: one saved source. It has a modality (paper, note, article, social, media), a one-sentence `claim`, entities, open questions, a memory `strength`, and three token sizes: `rawTokens` (original), `tokenCount` (what naive retrieval would fetch), `wovenTokens` (after pruning).
- **Edge**: `supports`, `contradicts` or `extends` between two strands.
- **CognitiveState**: a goal and constraints, the activated and pruned strand ids, `borderline` strands with the aperture value that admits each, braids, one projection per output mode, and an agent trace.
- **Braid**: a named cluster of strands with an insight and a suggested output mode.
- **Projection**: the written output. Sections are arrays of sentences carrying `[S-xx]` citations, so support can be checked sentence by sentence.

The data is 16 strands, 3 states (`context-engine`, `graph-memory`, `side-project`), 4 output modes (`connect`, `architecture`, `challenge`, `plan`), so 12 projections, plus 4 capture samples and telemetry figures.

## State and selection (`store/useLoom.ts`)

Stored: `stateId`, `mode`, `aperture` (0 to 100, default 35), per-state `overrides` (pin or prune), `braidId`, captured strands and edges for the session, strength changes, resolved questions, palette open.

**`useSelection()` is the single source of truth for what is lit.** Every page reads it.

    lit = override for this state, if any
          else (activated by the state) OR (borderline and aperture >= its threshold)

    woven     = sum of wovenTokens over lit strands
    candidate = sum of tokenCount over all strands
    reduction = 1 - woven / candidate

Other behaviour:
- `setState` resets the aperture and braid. Overrides are kept separately per state.
- `openBraid` pins the braid's strands and selects its output mode.
- `addStrand` assigns the next `S-xx` id and pins it to the current state.
- `reactivate` restores strength to 100 and pins.
- `useOpenQuestions()` lists unresolved questions from lit strands only.

## Drawing system (`strands/`)

- `geometry.ts`: Catmull-Rom sampling; `flow` (horizontal S curve), `rise` (vertical), `offshootPath`.
- `<Strands build={(w, h) => Strand2D[]} levels={{ id: n }} />`: renders lines into an absolutely positioned SVG and rebuilds on resize. **Memoise `build`.** Use `levels` to dim (below 1) or highlight (above 1.2) a line by id, so geometry is not recomputed on hover. A ref exposes `rebuild()`.
- `<Aperture open={0..1} />`: the dashed gold rings.
- `components/Converge.tsx`: the reusable "sources, ring, output line" diagram (landing hero and Loom).

Motion is CSS-driven, and reduced-motion settings are respected.

## Design approach

- Dark, flat, restrained: near-black background, hairline borders, one gold accent.
- Colour carries meaning: each modality has one hue, always with a text label too.
- Helvetica throughout.
- Layout follows content: side by side where things are compared or cause and effect (hero, Weave, Loom rows), stacked where they are read in order.
- Workspace pages fit one screen and long lists scroll inside their panel. The landing page scrolls.
- Desktop only (`body` has a minimum width of 1100px).

Shared classes in `index.css`: `.head`, `.meta`, `.panel`, `.strand-bar`, `.btn`, `.btn-gold`, `.btn-ghost`.

## Pages

### Landing `/` (`pages/Landing.tsx`)
- **Hero**: headline and buttons on the left; `Converge` and a projection card on the right.
- **How it works**: five horizontal tabs (arrow keys work) over one preview panel (`StagePreview`).
- **Technical thesis**: 2x2 grid with small figures.
- **Demo**: Learning/Building toggle; three sources on each side of one ring (`Both`).
- **Footer**: call to action.

### Loom `/loom` (`pages/Loom.tsx`)
- State header, then one `BraidRow` per braid: lines on the left, insight and "Open in Synthesis Studio" on the right.
- Right rail: just captured, unresolved questions (resolve, or pin and open Weave), dormant strands (strength below 40, with Reactivate).
- Floating quick capture, which calls `extract()` then `addStrand()`.

### Capture `/capture` (`pages/Capture.tsx`)
- Left: Note, URL/X, PDF, Image and Audio input, drag and drop, four samples.
- Right: inspector with summary, concepts, proposed edges (`EdgeFan`), open questions, "Add to graph".
- The one-second scan is a timer. Samples use prepared results; other input goes through `lib/extract.ts`, which links by word overlap. File contents are never read, only the file name.

### Weave `/weave` (`pages/Weave.tsx`)
- Top bar (`Intent`): state, output mode, aperture, reset.
- Left: token meter, lit strands (Prune), pruned strands (Pin).
- Right: `AgentStrip` trace and the cited `Projection`.
- Line start points are **measured from the DOM** (`data-strand`, `data-lit`), so lines follow rows as they move or scroll.
- A change of state, output or braid re-weaves automatically. Pin, prune or slider changes show a **Reweave** bar, and the document renders from a snapshot until you press it.
- Sentences whose sources are all pruned are dimmed, then removed on reweave. Lit strands the text does not cite appear under "Also woven in".
- Hovering a citation highlights its strand and line.

### Memory `/memory` (`pages/Memory.tsx`, three tabs)
- **Graph** (`MemoryGraph`): strands branch from concept nodes on a spine; modality and strength filters; inspector drawer; the view pans so the drawer does not cover the selection.
- **Memory tiers** (`MemoryTiers`): working, episodic and semantic columns, with a "Follow" tour of one strand.
- **Telemetry** (`Telemetry`): routing share, compression trend, latency table. All figures are mock except "This selection", which is live.

## Where to change things

| To change | Edit |
|---|---|
| Sources, states, braids, telemetry | `data/mockData.ts` |
| Generated documents | `data/projections.ts` |
| What counts as lit | `useSelection()` in `store/useLoom.ts` |
| Colours, fonts, buttons | `index.css` (modality hues: `MODALITY` in `mockData.ts`; some hex values are also inline) |
| A new page | add it to `pages/`, `App.tsx` (route and title) and `ROUTES` in `CommandPalette.tsx` |

## Connecting a real backend

These are the seams:
- `extract()` in `lib/extract.ts` becomes the ingestion call.
- `cognitiveStates[*].activatedStrandIds` and `borderline` become the retrieval and pruning response.
- `projections` becomes the model output. Keep the sentence-level citation format so support checking still works.
- `AgentStrip` currently plays on timers and would follow real progress events.

## Status and limits

- The production build passes. The main bundle is about 700 kB and is not code-split.
- Interactions were checked with throwaway browser scripts that are **not part of this repo**. There are no automated tests in the project.
- Looked at mainly at 1440x900 and 1280x720. At 1280x720 the Loom page scrolls to show the third braid.
- Nothing is committed to git.
