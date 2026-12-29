"""Brings the tables up to the latest migration."""

from alembic import command
from alembic.config import Config
from sqlalchemy import Engine


def upgrade_to_latest(engine: Engine) -> None:
    config = Config()
    config.set_main_option("script_location", "loomis:db/migrations")
    # One transaction: either every pending migration applies, or none does.
    with engine.begin() as connection:
        config.attributes["connection"] = connection
        command.upgrade(config, "head")
