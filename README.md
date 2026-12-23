# loomis

Frontend-only prototype. All data is mocked and lives in memory: refreshing resets it.

    npm install
    npm run dev      # http://localhost:5173
    npm run build    # typecheck + production build

## Where things are

| Path | What it holds |
|---|---|
| `src/data/mockData.ts` | Strands, concepts, edges, the three states, capture samples, telemetry |
| `src/data/projections.ts` | The 12 written outputs (3 states x 4 modes) with citations |
| `src/store/useLoom.ts` | Global state. `useSelection()` is the one place that decides what is lit or pruned |
| `src/strands/` | The line drawing: `Strands` (SVG lines) and `Aperture` (ring) |
| `src/components/Converge.tsx` | Sources, ring, output: used in the hero and on `/loom` |
| `src/fonts/` | TeX Gyre Heros, an open Helvetica (GUST licence) |
| `src/pages/` | One file per route |
| `src/components/ui/` | shadcn components |

## Layout

The landing page mixes side-by-side and stacked rows. Workspace pages fit one screen, with long lists scrolling inside their panel.

## Drawing strands

`<Strands build={(w, h) => Strand2D[]} levels={{ id: 1 }} />`. A strand is a list of points and a colour.
Memoise `build`; change `levels` to dim (below 1) or highlight (above 1.2) lines by id.
Lines stop moving under `prefers-reduced-motion`.
