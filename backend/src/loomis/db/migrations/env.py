"""Run by Alembic for every migration command."""

from alembic import context
from sqlalchemy import Connection

from loomis.config import Settings
from loomis.db.engine import build_engine
from loomis.db.models import Base


def run(connection: Connection) -> None:
    context.configure(connection=connection, target_metadata=Base.metadata)
    with context.begin_transaction():
        context.run_migrations()


if context.is_offline_mode():
    raise SystemExit("loomis migrations need a database connection.")

# The loomis command passes its own connection. The alembic command does not.
supplied = context.config.attributes.get("connection")
if supplied is not None:
    run(supplied)
else:
    with build_engine(Settings().sqlalchemy_url()).connect() as connection:
        run(connection)
