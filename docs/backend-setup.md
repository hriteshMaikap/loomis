# Backend setup (F1-T2)

What was set up, in order, and why. The decisions behind it are D6 to D10 in [US-1](stories/US-1-looms-home.md).

## Your part: the database login

loomis needs its own PostgreSQL user and two databases. In PowerShell:

```powershell
& "C:\Program Files\PostgreSQL\16\bin\psql.exe" -U postgres
```

Then, at the `postgres=#` prompt:

```sql
CREATE ROLE loomis LOGIN;
\password loomis
CREATE DATABASE loomis OWNER loomis;
CREATE DATABASE loomis_test OWNER loomis;
\q
```

`\password` asks for the password without showing it or saving it in your history.

Then, in `backend/`, copy the example settings and put that password in both lines of `.env`:

```powershell
Copy-Item .env.example .env
notepad .env
uv run pytest     # every test should pass
uv run loomis     # then open http://127.0.0.1:8000/health
```

**Why a separate user?** `postgres` can change every database on the server. `loomis` owns only its own two, so a bug in loomis can't damage your others.

## Working inside .venv

`uv run` uses `.venv` by itself. To activate it instead:

```powershell
Set-ExecutionPolicy -Scope Process RemoteSigned   # this window only
.venv\Scripts\Activate.ps1
```

The first line is needed because Windows blocks PowerShell scripts by default, and this machine still has that default. Git Bash needs only `source .venv/Scripts/activate`. Once active, `loomis`, `pytest` and `alembic` work without `uv run`.

## What was done, step by step

| # | Step | Why |
|---|---|---|
| 1 | Added `.venv`, `.env`, `__pycache__` and `.pytest_cache` to `.gitignore` | Before anything else, so a password can't be committed |
| 2 | `uv init --package --name loomis --python 3.13 backend` | A separate folder keeps Python apart from the React app. `--package` makes loomis installable, which gives us the `loomis` command |
| 3 | Set `link-mode = "copy"` for uv | uv normally hard-links packages, which can fail inside OneDrive |
| 4 | `uv venv --python 3.13`, then activated it | Packages stay in this project |
| 5 | `uv add fastapi uvicorn sqlalchemy alembic "psycopg[binary]" pydantic-settings` | See the table below |
| 6 | `uv add --dev pytest httpx` | Needed for testing only, so not part of the app |
| 7 | Removed the author email uv had copied from git into `pyproject.toml` | The file is pushed to GitHub |
| 8 | Wrote the modules below | |
| 9 | `alembic revision --autogenerate --rev-id 0001`, then compared the result with [data-model.md](data-model.md) | The first migration, which creates the three tables |
| 10 | Wrote and ran the tests | |

| Package | Its job |
|---|---|
| fastapi | Turns Python functions into a web API |
| uvicorn | The server that runs it |
| sqlalchemy | Describes the tables and talks to them |
| psycopg | The PostgreSQL driver under SQLAlchemy |
| alembic | Migrations: numbered, repeatable changes to the tables |
| pydantic-settings | Reads and checks the settings in `.env` |

`uv.lock` records the exact versions. Commit it, so every machine gets the same ones.

## Folders

```
backend/
  pyproject.toml, uv.lock   packages
  .env.example              settings to copy into .env
  alembic.ini               for the alembic command only
  src/loomis/
    cli.py                  the loomis command: update tables, then serve
    app.py                  puts the parts together
    config.py               settings
    health.py               GET /health
    looms/                  GET /api/looms, and the LoomCatalog shape it relies on
    samples/                the sample looms, and what loads them
    db/
      engine.py             connections
      models.py             the three tables
      migrate.py            applies migrations
      health.py             "does PostgreSQL answer?"
      looms.py              reads the looms for the home page
      migrations/versions/  one file per change to the tables
  tests/
```

## What happens when you run `loomis`

1. `config.py` reads the settings. If one is missing or malformed, loomis says which and stops.
2. `migrate.py` compares the database with `migrations/versions/` and applies what is missing, in one transaction: all of it, or none.
3. `app.py` builds the API with its database connection, and uvicorn serves it on `127.0.0.1:8000`.

## Where SOLID shows up

| Principle | Here |
|---|---|
| **Single responsibility** | One reason to change per file. A new setting touches `config.py`; a new column touches `models.py` and adds a migration |
| **Open/closed** | `/health` works through a list of checks. When we add Ollama, it gets a new check, and `health.py` stays as it is |
| **Liskov substitution** | Any check can stand in for another, because all keep one promise: answer True or False, never raise |
| **Interface segregation** | `HealthCheck` asks only for a name and `is_healthy()`, so a check needs no database methods |
| **Dependency inversion** | `health.py` depends on the `HealthCheck` shape, not on PostgreSQL. Only `app.py` picks the real one |

`looms/` follows the same pattern: `router.py` depends on the `LoomCatalog` shape, and `db/looms.py` is the PostgreSQL version of it. There is no service layer, because there are no rules between the API and the query yet.

## Tests

They run the real `loomis` command against a real PostgreSQL database. Nothing is mocked.

| Test | Promise |
|---|---|
| One command starts loomis on an empty database | The tables are created, `/health` is good, and the home page query runs |
| Saved looms survive a restart | Stopping and starting loses nothing |
| The tables protect what I save | Blank names, unknown kinds, duplicates and missing strands are refused; deleting a loom keeps its strands |

## Catches

- **The tests empty their database every time.** They refuse to run unless its name ends in `_test`.
- **Special characters in the password** must be encoded in `.env`, because it is part of an address: `@` becomes `%40`.
- **OneDrive syncs `.env` and `.venv`.** Git ignores them, but OneDrive doesn't, so the password gets a copy in your OneDrive. Use one that you use nowhere else. Moving the repo out of OneDrive would fix both.
- **Starting takes about 5 seconds** here, nearly all of it Python loading libraries.
- **Alembic doesn't notice changed `CHECK` rules.** When we add a strand kind, that migration has to be written by hand.
- **Migrating at startup suits one copy of loomis.** With several copies on a host, it should become a separate deploy step.
- **pgvector is not switched on yet.** It needs one command from `postgres` when F5 begins, and the test clean-up will then have to keep it.

## Assumptions

- loomis answers only to this computer (`127.0.0.1`), because it has no accounts yet.
- Database calls are synchronous. That is simpler, and FastAPI runs them in threads. Async psycopg also doesn't work with Windows' default event loop.
- The React app isn't connected yet. That is F1-T5.
