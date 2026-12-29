# loomis backend

FastAPI and PostgreSQL. First time here? Follow [the setup guide](../docs/backend-setup.md).

Run these from `backend/`:

| To | Run |
|---|---|
| Install everything | `uv sync` |
| Start loomis (updates the tables first) | `uv run loomis` |
| Add the sample looms, if the database is empty | `uv run loomis load-samples` |
| Run the tests | `uv run pytest` |
| Write a migration after changing `models.py` | `uv run alembic revision --autogenerate --rev-id 0002 -m "what changed"` |

Add packages with `uv add`, never pip. Looms: http://127.0.0.1:8000/api/looms. API docs: http://127.0.0.1:8000/docs
