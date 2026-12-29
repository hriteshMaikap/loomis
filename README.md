# loomis

Frontend-only prototype. It starts with sample data; what you add is saved in this browser (`Ctrl K`, then "Reset to sample data" to start over).

    npm install
    npm run dev      # http://localhost:5173
    npm run build    # typecheck + production build

The backend is in [backend/](backend/README.md). Only the home page, `/loom`, uses it so far. The other pages run on demo data in the browser.

To run both together, from PowerShell (Ctrl+C stops both):

    & "C:\Program Files\Git\bin\bash.exe" run.sh

In Git Bash, `./run.sh` is enough.

## Real models (optional)

With [Ollama](https://ollama.com) running, loomis reads captures, compares meaning and writes drafts on your computer.
Without it, captures use a keyword reader and drafts are samples or assembled from your strands.

    ollama pull nomic-embed-text   # matching by meaning
    ollama pull qwen2.5:3b         # reading and writing

## Where things are

| Path | What it holds |
|---|---|
| `src/data/mockData.ts` | Sample strands, concepts, edges, projects and capture samples |
| `src/data/projections.ts` | Hand-written sample drafts with citations |
| `src/lib/select.ts` | Which strands serve a project, and why |
| `src/lib/compose.ts`, `ollama.ts`, `extract.ts` | Writing drafts and reading captures |
| `src/store/useLoom.ts` | Saved state. `useSelection()` is the one place that decides what is in context |
| `src/strands/` | The line drawing: `Strands` (SVG lines) and `Aperture` (ring) |
| `src/components/Converge.tsx` | Sources, ring, output: used in the hero and on `/loom/:id` |
| `src/fonts/` | TeX Gyre Heros, an open Helvetica (GUST licence) |
| `src/pages/` | One file per route |
| `src/components/ui/` | shadcn components |

## Layout

The landing page mixes side-by-side and stacked rows. Workspace pages fit one screen, with long lists scrolling inside their panel.

## Drawing strands

`<Strands build={(w, h) => Strand2D[]} levels={{ id: 1 }} />`. A strand is a list of points and a colour.
Memoise `build`; change `levels` to dim (below 1) or highlight (above 1.2) lines by id.
Lines stop moving under `prefers-reduced-motion`.
