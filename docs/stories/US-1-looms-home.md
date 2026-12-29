# US-1: Looms home

| | |
|---|---|
| **Epic** | loomis: turn what I collect into something I can learn from or build |
| **Status** | in_progress |
| **Page** | `/loom`, plus opening one loom at `/loom/:id` |
| **Features** | 6, with 29 tasks |

## User story

> As someone collecting ideas across several interests, when I open loomis, I want to see all my looms together and ask about them, so I can understand where my thinking is heading and choose which one to work on.

A **loom** is a bucket for one idea or project. It holds **strands**: the links, notes, papers and memos saved to it.

## Objectives

1. **Overview:** show every loom in one place, instead of opening straight into one project.
2. **Direction:** say in one line where each loom is heading.
3. **Continuity:** let me add new ideas while I am inside a loom, without leaving it.
4. **Insight:** let me ask about my looms in plain language and see which strands the answer came from.

## Outcomes

The story is done when all of these are true:

- [ ] I can tell what each loom is about and when I last touched it, without opening it.
- [ ] I can pick a loom to work on within about 10 seconds of arriving.
- [x] I can create a loom from the home page, and editing one is clearly a separate action.
- [ ] I can save an idea from inside a loom, and it belongs to that loom.
- [ ] I can ask about one loom or all of them, and open every source an answer cites.
- [ ] When my looms don't hold an answer, I am told so.
- [ ] Everything is still there after a restart.

## Sample scenarios and ideal outputs

The examples use the demo's sample strands. They show the quality to aim for, not exact wording.

### A. Coming back after a few days
**I do:** open `/loom`.
**Ideal output:** my looms, most recently active first.

> **Context Engine V1** · 7 strands · active today
> Moving from "why long contexts fail" to "how a small model decides what to keep".

### B. First visit
**I do:** open `/loom` with nothing saved.
**Ideal output:** one sentence on what a loom is, and one clear action: create the first one. No empty panels, and no chat box, since there is nothing to ask about.

### C. A new idea while working
**I do:** open Context Engine V1 and type "Let the pruner say why it dropped something".
**Ideal output:** the idea appears in that loom straight away. Its links to other strands follow when processing finishes. I never leave the page.

### D. Asking one loom
**I ask:** "What is the weakest part of my context engine idea?"
**Ideal output:**

> Nothing you saved measures how often the pruner is wrong. Your note treats keep-or-drop as an easy decision but gives no error rate [S-05]. LLMLingua's results are for compressing tokens, so they may not carry over to dropping whole claims [S-04].

### E. Asking across looms
**I ask:** "What do my projects have in common?"
**Ideal output:** names the looms involved and the shared idea.

> **Context Engine V1** and **Side Project Spec** both rest on one idea: a written goal decides what is relevant [S-06].

### F. Asking something my looms don't cover
**I ask:** "How should I price this?"
**Ideal output:**

> None of your looms cover pricing yet. Save something about it and ask again.

A general answer presented as if it came from my notes would be a failure.

## Not in this story

- Treating a loom as a learning or a building destination (later story)
- Changes to the memory graph or the landing page
- Accounts, sharing and sync between devices

---

# How to track work here

- **Status:** `backlog` → `ready` → `in_progress` → `in_review` → `done`, or `dropped`.
- **Blocked is not a status.** Put a blocker's ID in the Blocker column and describe it under the feature. The task keeps its status, so we can see where it got stuck.
- **Size** is how much work a task involves: S (one small change), M (several connected changes), L (consider splitting).
- **Effort** is the time actually spent, filled in as work happens, for example `1h 30m`.
- **Decisions** are logged under the feature they belong to: what was chosen, the facts and opinions behind it, what else was considered, and what would change it. Facts that were checked say so.
- **Comments** are dated, with the task ID and who wrote them.
- A feature is `done` when its acceptance criteria are ticked, not when its tasks run out.

## Progress

| Feature | Builds towards | Needs | Status | Tasks done |
|---|---|---|---|---|
| F1 See all my looms | Overview | none | done | 7 / 7 |
| F2 Create and manage looms | Overview | F1 | done | 4 / 4 |
| F3 Work inside a loom | Continuity | F1 | in_progress | 1 / 5 |
| F4 Loom direction | Direction | F1, F3 | backlog | 0 / 4 |
| F5 Ask one loom | Insight | F3 | backlog | 0 / 5 |
| F6 Ask across looms | Insight | F4, F5 | backlog | 0 / 4 |

---

## F1: See all my looms

**Goal:** `/loom` shows every loom as a card, loaded from a real backend instead of the browser.

**Acceptance criteria**
- [x] Each card shows the loom's name, goal, strand count and last activity.
- [x] Looms are ordered by latest activity.
- [x] Clicking a card opens that loom.
- [x] Loading, empty and "backend not running" each have their own clear state.
- [x] Data survives restarting both the app and the backend.

| ID | Task | Done when | Size | Effort | Status | Blocker |
|---|---|---|---|---|---|---|
| F1-T1 | Design the data model: looms, strands, their membership, links | Reviewed and written in [data-model.md](../data-model.md) | M | | done | |
| F1-T2 | Set up the backend project and database | It starts with one command and creates its tables. See [backend-setup.md](../backend-setup.md) | M | about 15m | done | |
| F1-T3 | Load the sample looms and strands | A fresh database shows the three sample looms | S | about 5m | done | |
| F1-T4 | API to list looms with count and last activity | Tested, including with no looms | S | about 10m | done | |
| F1-T5 | Build the home page and loom card | Matches the criteria at 1440 and 1280 wide | M | about 20m | done | |
| F1-T6 | Loading, empty and offline states | Each one checked in the browser | S | about 20m | done | |
| F1-T7 | Give the home page loomis's own identity | Hritesh is happy with how it looks and moves | M | about 45m | done | |

**To settle in this feature**
- When a strand's text is edited, do we keep the earlier version? Suggested: yes, because older answers may cite it. Accepted with the data model (D6), to be designed later. Nothing in F1 edits strands, so this only has to be settled before editing is built.

**Decisions**

**D1 · 2026-12-26 · PostgreSQL is the database** (F1-T1, F1-T2)
- *Why (Hritesh):* loomis needs several kinds of search, including embedding search, from the same database. It should be hosted one day, and SQLite isn't reliable enough for that.
- *Checked:* PostgreSQL 16.6 with pgvector 0.8.0 is already installed on this machine. Postgres also has built-in full-text search.
- *Note on the argument:* SQLite is reliable at storing data. The stronger case against it here is hosting: it allows one writer at a time and has no server of its own for a hosted app to connect to.
- *Considered:* SQLite (Claude's first suggestion, for its simple local setup); a separate vector database (a second system to keep in sync).
- *Would change it:* search needs that Postgres can't meet at our size.

**D2 · 2026-12-26 · Python with FastAPI for the backend** (F1-T2)
- *Why (Hritesh):* the project should demonstrate Applied AI Engineer skills, and Python is the safest bet for that. A different language would be worth learning only if the industry were moving to it for AI systems.
- *Checked:* no such move away from Python was found. JetBrains' 2026 survey reports Python as the most used language, at 65%. TypeScript leads on GitHub by contributors and is growing in LLM applications. No survey of AI engineers specifically was found. Read from search summaries, not the full reports: [JetBrains 2026](https://blog.jetbrains.com/research/2026/11/state-of-developer-ecosystem-2026/), [GitHub Octoverse](https://github.blog/news-insights/octoverse/typescript-python-and-the-ai-feedback-loop-changing-software-development/).
- *Considered:* TypeScript for the backend. The frontend already uses it, so the project shows both.
- *Would change it:* the main model and evaluation tools moving away from Python.

**D3 · 2026-12-26 · A strand can be in several looms, and mean something different in each** (F1-T1)
- *Why (Hritesh):* the user decides where an idea belongs, and may use the same strand differently in each loom.
- *Result:* `loom_strands` has its own `takeaway`, so the meaning in one loom is stored apart from the strand.
- *Considered:* copying the strand into each loom, which leaves versions to keep in sync.

**D4 · 2026-12-26 · An edit changes everywhere or in one loom, depending on what is edited** (F1-T1)
- *Why (Hritesh):* a loom-specific change should update only that loom, and a general change should update everywhere. A robust database should guarantee this.
- *Result:* each column lives with what it depends on, so the table decides the scope of an edit. Tested: a new title showed in both looms, a new takeaway in only one.
- *Accepted with the data model (D6):* the captured text of papers, articles and threads can't be edited, because it is the evidence behind citations.

**D5 · 2026-12-26 · Activity means adding a strand or editing the loom** (F1-T4)
- *Why:* opening a loom doesn't count, otherwise browsing would reorder the home page. Proposed by Claude, agreed by Hritesh.
- *Result:* calculated when the page loads, never stored. Editing a takeaway counts as editing the loom.

**D6 · 2026-12-26 · The data model is accepted for basic displays; AI logic comes later** (F1-T1)
- *Why (Hritesh):* accepted for now, at least for basic displays. Other AI logic will be embedded later.
- *Result:* only `looms`, `strands` and `loom_strands` are built. The tables for readings, links, embeddings and chat are listed under "Added later" in data-model.md.
- *Would change it:* review the model again when the first AI feature starts (F3-T3).

**D7 · 2026-12-26 · uv only, with a project .venv** (F1-T2)
- *Decided (Hritesh):* a clean folder structure and a separate `.venv`, made and managed with uv commands only. No pip.
- *Result:* everything Python is in `backend/`, on Python 3.13, with exact versions in `uv.lock`.

**D8 · 2026-12-26 · The code follows SOLID** (F1-T2)
- *Decided (Hritesh):* follow the SOLID principles accurately.
- *Result:* one job per module, and concrete parts are chosen only in `app.py`. No layers were added ahead of need.

**D9 · 2026-12-26 · Tests check outcomes, on the real thing** (F1-T2, and every later task)
- *Decided (Hritesh):* testing should focus only on the expected outcome of the feature. No mocks and no extras.
- *Result:* the tests run the real `loomis` command against a real PostgreSQL database.
- *Cost:* they take about 25 seconds and need PostgreSQL running.

**D10 · 2026-12-26 · Synchronous database calls, and migrations at startup** (F1-T2)
- *Why (Claude, not yet reviewed):* synchronous code is simpler, and async psycopg doesn't work with Windows' default event loop. Migrating at startup is what makes it one command.
- *Would change it:* many simultaneous users, or several copies of loomis on a host.

**D11 · 2026-12-26 · Samples load only when asked, and only into an empty database** (F1-T3)
- *Why (Claude, accepted with F1-T3):* loading them automatically would hide the first-visit screen (scenario B) and mix invented ideas with real ones. `uv run loomis load-samples` refuses if anything is already saved.
- *Result:* sample ages count back from the day they are loaded, so the home page looks recently used.
- *Considered:* loading at startup; a migration, which would put samples into every database for good.

**D12 · 2026-12-29 · One bash script runs the whole system** (F1)
- *Decided (Hritesh):* everything has to be running before a task can be reviewed, so one script starts the backend and the website.
- *Result:* `run.sh` in the project root. Ctrl+C stops both, and if either one stops, so does the other.
- *Note:* in PowerShell, start it with Git Bash's full path. Plain `bash` can open Windows' own Linux shell, which doesn't have our tools.

**D13 · 2026-12-29 · The home page reads `GET /api/looms`** (F1-T4)
- *Why (Claude, accepted with F1-T4):* one request returns everything a card needs: id, name, goal, strand count and last activity. The `/api` prefix keeps these addresses apart from the website's own pages, such as `/loom`.
- *Result:* the API depends on a `LoomCatalog` shape, and only `app.py` chooses the PostgreSQL version of it. There is no paging, because one person's looms fit in one reply.
- *Would change it:* hundreds of looms.

**D14 · 2026-12-29 · How the home page and its cards work** (F1-T5)
- *Why (Claude, accepted with F1-T5):* the home page is about every loom, so the top bar no longer shows one project there. Each card draws one thread per strand (up to 40), so a fuller loom looks fuller. Activity reads as "today" or "3 days ago", then as a date after a month.
- *Until F3:* a loom's own page still shows the demo's browser data. D19 says how the two are linked.

**D15 · 2026-12-29 · Each failure says what stopped and how to fix it** (F1-T6)
- *Why (Claude, accepted with F1-T6):* a stopped backend and a stopped database need different fixes, so they get different messages, each with "Try again". The backend answers 503 when PostgreSQL is down, and the web server answers 502 when the backend is down.
- *Empty state:* it says what a loom is and gives the command for the sample looms. Scenario B asks for "create the first one". That button comes with F2-T2, because creating a loom isn't possible yet.

**D16 · 2026-12-29 · The home page is a working loom** (F1-T7)
- *Why (Hritesh):* the first version was boring and had no identity. The looms were just straight lines, and threads should move in the background.
- *Result (Claude, accepted with F1-T7):* every moving thread is a real strand, coloured by its kind, and runs into each loom that holds it. Each loom weaves its strands into cloth: one colour band per strand, more cloth for more strands, and one of five weave patterns chosen by its ID. Pointing at a loom lights its threads. When nothing can be shown, loose threads drift instead.
- *Where it comes from:* loomis's name, the landing page's threads, and data weaving, where the data decides the pattern ([Weave the Wind](https://alumni.artez.nl/?p=4158), [weaving data](https://ucclibrary.pressbooks.pub/weaving-data/?p=95)). Read as search summaries.
- *Changed 2026-12-29 (Hritesh):* with more than three looms the animation looked very weird, because threads for lower rows squeezed down between the cards. Each row now has its own threads, flowing in from the right through the space above it.
- *Limits:* the API sends each loom's newest 24 strands, and the page moves at most about 48 threads. It holds still for people who ask their system for less motion.

**Blockers**
- **F1-B1** · resolved 2026-12-26 · Hritesh creates the `loomis` database user and its two databases, so the password stays private. Steps are in [backend-setup.md](../backend-setup.md).

**Comments**
- 2026-12-26 · F1-T1 · Claude · Drafted three tables and tested them on a temporary PostgreSQL 16 database: the home page query with and without looms, edit scope, duplicate and missing references, blank names, deleting a loom, and IDs not being reused. All behaved as intended.
- 2026-12-26 · F1-T2 · Claude · Built and tested on a temporary PostgreSQL 16 server: 3 tests pass. Also checked by hand: missing or malformed settings and an unreachable database stop with a clear message; `/health` turns 503 when PostgreSQL stops and recovers when it returns; the migration can be undone and reapplied; the models match the tables. Not yet run on Hritesh's own server (F1-B1).
- 2026-12-26 · F1-T2 · Hritesh · 3 passed on my own server.
- 2026-12-26 · F1-T3 · Claude · Added `loomis load-samples`: 3 looms, 16 strands, 21 memberships. All 5 tests pass on Hritesh's server, in `loomis_test`. The sample strands hold summaries, because the demo never had the original texts. Claims, questions, concepts and links stay in the demo's `mockData.ts` until F3 has tables for them, and learning/building mode waits for its own story.
- 2026-12-29 · F1-T3 · Hritesh · Confirmed.
- 2026-12-29 · F1-T3 · Claude · The samples have not been loaded into the real `loomis` database yet: it has never held a row. They load correctly in `loomis_test`.
- 2026-12-26 · F1-T4 · Claude · Two sample looms tie on last activity, which left their order to chance. The home query now puts the newer loom first on a tie.
- 2026-12-29 · F1-T4 · Claude · Built `GET /api/looms`. All 8 tests pass, 3 of them new: no looms, the sample looms, and the activity rule in D5. If PostgreSQL stops while loomis is running, this address returns a plain 500 error; F1-T6 will turn that into a clear offline state.
- 2026-12-29 · F1-T4 · Hritesh · Confirmed.
- 2026-12-29 · F1-T5 · Claude · Checked in the browser at 1440 and 1280 wide with the sample looms: count, goal, activity and order match the database. Opening a card, refreshing, going back, an unknown address, the loom switcher, the open threads link and search all work. Also checked, on `loomis_test`: no goal, very long names, 0, 1 and 60 strands, and an old loom. The count on a card can differ from "in context" on the loom's page (6 and 7 for Graph RAG & Memory), because the demo picks its own strands. Loading, empty and offline are plain text for now (F1-T6).
- 2026-12-29 · F1-T5 · Hritesh · Confirmed.
- 2026-12-29 · F1-T6 · Claude · Saw every state in the browser by causing it for real on a temporary PostgreSQL server: an empty database, a locked table (loading), a stopped database and a stopped backend. "Try again" recovered from both failures. These checks were by hand; there is no automated test for them.
- 2026-12-29 · F1-T6, F1-T7 · Hritesh · Confirmed. Feature 1 is done.

---

## F2: Create and manage looms

**Goal:** creating a loom belongs to the home page; editing belongs to the loom itself.

**Acceptance criteria**
- [x] I can create a loom with only a name. A goal is optional.
- [x] I can edit a loom's name, goal, current problem and limits.
- [x] I can archive a loom and bring it back. Its strands are never deleted.

| ID | Task | Done when | Size | Effort | Status | Blocker |
|---|---|---|---|---|---|---|
| F2-T1 | API to create, edit, archive and restore | Tested, including empty and duplicate names | S | | done | |
| F2-T2 | "New loom" on the home page, including the empty state | The new card appears without a reload | S | | done | |
| F2-T3 | Move editing into the loom; remove "New project" from the focus card | Create and edit no longer sit together | S | | done | |
| F2-T4 | Archive and restore | Archived looms leave the home page and can be found again | S | | done | |

**D17 · 2026-12-29 · Two looms may share a name, with a gentle warning** (F2-T1, F2-T2)
- *Decided by Claude, accepted with F2-T1 and F2-T2:* Hritesh started Feature 2 with this question open, so Claude used its own suggestion. The dialog says the name is taken and still lets you use it.
- *Why:* an ID identifies a loom, not its name, and refusing a name would interrupt someone in the middle of an idea.

**D18 · 2026-12-29 · How changing a loom works** (F2-T1)
- *Decided by Claude, accepted with F2-T1 and F2-T2:*
  - A name is 1 to 120 characters, with outer spaces removed.
  - An edit changes only the fields that are sent, and counts as activity.
  - Archiving and restoring don't count as activity, so a restored loom returns to its old place.
  - Nothing in the API deletes a loom or its strands.

**D19 · 2026-12-29 · A loom is edited inside the loom, and saved in PostgreSQL** (F2-T3)
- *Why (Hritesh):* "New project" beside "Edit focus" was confusing. Creating belongs to the home page.
- *How (Claude, accepted with F2-T3):*
  - "Edit loom" on the loom's own page changes its name, goal, current problem and limits. Only what changed is sent, so saving without a change isn't activity.
  - The Learning or Building choice is gone from the form, because Hritesh moved it to a later epic. A new loom's workspace uses "building" until then.
  - Every loom now opens a workspace, because "New project" used to be the only way to get one.
- *Until F3:* the rest of the workspace is still kept in the browser. `src/lib/workspace.ts` links it to its loom by ID, so renaming is safe, and F3 deletes that file. Clearing the browser's storage after renaming a sample loom loses its sample strands in the workspace.

**D20 · 2026-12-29 · Archiving puts a loom away without losing it** (F2-T4)
- *How (Claude, accepted with F2-T4):*
  - "Archive" sits beside "Edit loom" and asks for no confirmation, because it can be undone.
  - Archived looms are in a closed list at the bottom of the home page, which appears only when there are any. "Bring back" returns a loom to its old place.
  - They are also left out of the switcher and search. A saved link to one still opens, and offers to bring it back.

**Blockers:** none
**Comments**
- 2026-12-29 · F2-T1, F2-T2 · Hritesh · Confirmed.
- 2026-12-29 · F2-T3 · Hritesh · Confirmed.
- 2026-12-29 · F2-T4 · Hritesh · Confirmed. Feature 2 is done.

---

## F3: Work inside a loom

**Goal:** opening a loom takes me to its Weave workspace, where I can also add new ideas.

**Acceptance criteria**
- [x] `/loom/:id` opens the loom's workspace, and the link works after a refresh.
- [ ] A capture box there saves to this loom.
- [ ] A new strand appears immediately; its concepts and links follow in the background.
- [ ] If processing fails, the original text is kept and I can retry.
- [x] I can get back to all looms in one click.

| ID | Task | Done when | Size | Effort | Status | Blocker |
|---|---|---|---|---|---|---|
| F3-T1 | Route each loom to its own Weave workspace | Links, refresh and back button all work | M | | done | |
| F3-T2 | API to save a strand to a loom | The original is stored before any processing | S | | backlog | |
| F3-T3 | Process captures in the background: concepts, questions, links | A slow or missing model never blocks saving | M | | backlog | |
| F3-T4 | Capture box in the workspace, with progress and retry | Scenario C works from start to finish | M | | backlog | |
| F3-T5 | Move selection and drafts from the browser to the backend | Weave works as before with the browser's storage cleared | L | | backlog | |

**D21 · 2026-12-29 · A loom opens on Weave, with an Overview beside it** (F3-T1)
- *Why (Hritesh):* opening a loom should go to its workspace.
- *How (Claude, accepted with F3-T1):*
  - `/loom/:id` is the Weave workspace. `/loom/:id/overview` keeps the focus, braids, open threads and quick capture.
  - "Weave" left the sidebar and search, because weaving always belongs to one loom. The old `/weave` address opens the loom you were last in.
  - "All looms", "Edit loom" and "Archive" are in one bar on both views.

**D22 · 2026-12-29 · A capture with no loom goes to an "Unsorted" loom** (F3-T2 to F3-T4)
- *Suggested by Claude:* "Unsorted" keeps it safe and proposes a home for it. Hritesh said to start Feature 3 when asked with this suggestion in the question.
- *Not built yet.* Nothing can be captured without a loom until the capture API exists.

**Blockers:** none
**Comments**
- 2026-12-29 · F3-T1 · Hritesh · Confirmed.

---

## F4: Loom direction

**Goal:** each loom keeps a short, current summary of where it is heading.

**Acceptance criteria**
- [ ] Each card shows a one-line direction based only on that loom's strands.
- [ ] It updates in the background after the loom changes.
- [ ] A loom with too little in it says so, instead of guessing.
- [ ] I can correct the line, and my wording is not overwritten.

| ID | Task | Done when | Size | Effort | Status | Blocker |
|---|---|---|---|---|---|---|
| F4-T1 | Define the summary: about, recent change, still open | Written, with an ideal example for each sample loom | S | | backlog | |
| F4-T2 | Compare small models on those examples | One model chosen, with the results recorded here | M | | backlog | |
| F4-T3 | Generate and store summaries when a loom changes | Several quick captures cause one update, not several | M | | backlog | |
| F4-T4 | Show and correct the direction on the card | Scenario A works from start to finish | S | | backlog | |

**To settle in this feature**
- How many strands are enough for a direction?

**Blockers:** none
**Comments:** none

---

## F5: Ask one loom

**Goal:** ask a question about a single loom and get an answer built from its strands.

**Acceptance criteria**
- [ ] Every claim taken from my strands cites one, and the citation opens it.
- [ ] Anything the model adds itself is labelled.
- [ ] If the loom doesn't cover the question, the answer says so.
- [ ] I can stop an answer while it is being written.

| ID | Task | Done when | Size | Effort | Status | Blocker |
|---|---|---|---|---|---|---|
| F5-T1 | Write test questions with ideal answers | At least 10, including 3 the loom can't answer | M | | backlog | |
| F5-T2 | Pick the strands that serve a question | The right strands are found for the test questions | M | | backlog | |
| F5-T3 | API that answers with citations, as it is written | Citations only point to strands that were provided | M | | backlog | |
| F5-T4 | Chat box and answer view | Scenarios D and F work from start to finish | M | | backlog | |
| F5-T5 | Score answers against the test questions | Results recorded here, with the misses listed | S | | backlog | |

**To settle in this feature**
- What kinds of question should loomis answer well first?
- Is chat history kept, and how much of it does the model see?
- Can an answer be saved into the loom? Suggested: only when I choose to.

**Blockers:** none
**Comments:** none

---

## F6: Ask across looms

**Goal:** ask from the home page and get an answer that draws on every relevant loom.

**Acceptance criteria**
- [ ] The chat box on `/loom` covers all looms, and can be narrowed to one.
- [ ] The answer names the looms it used, and each name opens that loom.
- [ ] Unrelated looms are left out.
- [ ] The chat box is hidden until there is something to ask about.

| ID | Task | Done when | Size | Effort | Status | Blocker |
|---|---|---|---|---|---|---|
| F6-T1 | Add test questions that span looms | At least 6, with the looms each should use | S | | backlog | |
| F6-T2 | Choose relevant looms from their summaries, then their strands | The expected looms are chosen for the test questions | M | | backlog | |
| F6-T3 | Chat on the home page, with a loom filter | Scenario E works from start to finish | M | | backlog | |
| F6-T4 | Check the whole story against its outcomes | Every outcome at the top is ticked or has a follow-up | S | | backlog | |

**To settle in this feature**
- How should "where am I heading?" be answered when looms point in different directions?

**Blockers:** none
**Comments:** none

---

# Templates

**Decision:** `D1 · 2026-01-31 · what was decided (task)`, then *Why* and who said it, *Checked*, *Considered*, *Would change it*

**Blocker:** `B1 · F1-T2 · opened 2026-01-31 · what is stopping it · resolved: date and how`

**Comment:** `2026-01-31 · F1-T2 · name · comment`
