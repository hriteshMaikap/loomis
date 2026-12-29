# loomis: technical guide

A frontend-only, desktop-first prototype: save sources, set the focus of a project, and get a cited draft built from only the relevant ones. There is no backend or auth. Data is saved in `localStorage`; models, when used, run locally through Ollama.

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
| State | zustand 5, persisted to `localStorage` |
| Models | Ollama on `localhost:11434` (optional) |
| PDF text | `pdfjs-dist`, loaded only when a PDF is dropped |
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
                            MemoryTiers, Telemetry (Activity tab), FocusCard, NewLoom, EditLoom, LoomForm (what those two share), ArchiveLoom (archive, bring back, the archived list), strand (shared bits), ui/ (shadcn)
      strands/              geometry.ts, Strands.tsx, Aperture.tsx
      store/useLoom.ts      saved state, selection hooks, braids, threads
      data/                 types.ts, mockData.ts, projections.ts
      lib/                  select.ts, compose.ts, extract.ts, ollama.ts, readFile.ts, hooks.ts, utils.ts
    index.html              loading splash (inline SVG and CSS)

## Routing and shell

`/` is standalone. `/loom`, `/loom/:id`, `/loom/:id/overview`, `/capture` and `/memory` render inside `Shell`: an 84px sidebar plus a top bar with the state switcher, goal, lit/pruned counts, open-question count and search. Unknown paths redirect to `/`. `CommandPalette` (Ctrl/Cmd+K) is mounted globally and can switch project, navigate, choose what to write, jump to a strand or reset to sample data.

Deep links: `/memory?strand=S-05` opens that strand's inspector, and `/loom/:id#threads` highlights the open threads.

## Domain model (`data/types.ts`)

- **Strand**: one saved source, with a one-sentence `claim`, entities, open questions, `strength`, token sizes and `savedFor` (the projects it was saved under).
- **Edge**: `supports`, `contradicts` or `extends`.
- **Project**: a main idea and its focus: mode (learning or building), goal, current problem, limits.
- **Braid**: linked strands in context. Sample projects have written ones; others are found from edges.
- **Draft**: a `Projection` (sentences carrying `[S-xx]` citations), the strand ids it was written from, and who wrote it (`sample`, `assembled` or `model`).
- **Thread**: an open question or next step.

## Selection (`lib/select.ts`)

    match = similarity of the strand to the focus (embeddings, or word overlap without them), on an absolute scale
    score = 0.40 saved-for-project + 0.35 match + 0.15 Personalized PageRank + 0.10 strength

A strand is considered only if it was saved for the project or `match` clears a floor, so a goal nothing speaks to gets an empty context. The Focused to Exploratory slider lowers the floor and allows more strands (4 to 12). Strands added or removed by hand override the result. **`useSelection()` is the single source of truth.**

Feedback in the Studio changes `strength`: keep +6, reject -12, correct -4 (and the correction is saved as a new note).

## Writing and reading (`lib/compose.ts`, `lib/extract.ts`)

- The writer is asked for JSON following `schema()`, so each sentence names one of the strands it was given, or `none` (shown as the model's own guess). That is the model's claim of support; nothing verifies it.
- Without a model, the Studio shows the sample draft trimmed to the strands in context, or `assemble()` lays out their claims and links.
- Capture reads typed text, text files and the first 8 pages of a PDF. Images and audio are not read; the user describes them.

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

- **Landing** `/`: hero, five-step tabs, technical thesis, Learning/Building demo.
- **Your looms** `/loom`: a card for every loom, from the backend's `GET /api/looms`. The top bar shows no project here. `strands/LoomThreads.tsx` draws the moving threads and `strands/LoomCloth.tsx` each loom's cloth, both from the strands in that reply.
- **Overview** `/loom/:id/overview`, the second view of an open loom: focus card, braids, open threads, quick capture.
- **Capture** `/capture`: input and assimilation inspector; click a link type to change it.
- **Weave** `/loom/:id`, the first view of an open loom (`/weave` redirects to the last one): choose what to make or ask a question, ingredients, cited draft with keep, correct, reject and go deeper, export to Markdown.
- **Memory** `/memory`: graph, memory tiers, activity.

## Where to change things

| To change | Edit |
|---|---|
| Sample strands, projects, braids | `data/mockData.ts` |
| Sample drafts | `data/projections.ts` |
| What gets selected | `lib/select.ts` |
| Model prompts and reply shape | `lib/compose.ts`, `lib/extract.ts` |
| Colours, fonts, buttons | `index.css` (modality hues: `MODALITY` in `mockData.ts`; some hex values are also inline) |
| A new page | add it to `pages/`, `App.tsx` (route and title) and `ROUTES` in `CommandPalette.tsx` |

## Status and limits

- The production build passes. The main bundle is about 700 kB.
- Checked with throwaway browser scripts at 1440x900; there are no automated tests in the project.
- Similarity cut-offs were set by hand for `nomic-embed-text`. Whether this selection beats plain vector search has not been measured.
