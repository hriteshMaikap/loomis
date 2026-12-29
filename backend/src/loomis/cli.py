"""The `loomis` command. Every use of it updates the tables first."""

import argparse
import sys

import uvicorn
from pydantic import ValidationError
from sqlalchemy import Engine
from sqlalchemy.exc import OperationalError
from sqlalchemy.orm import Session

from loomis.app import create_app
from loomis.config import Settings
from loomis.db.engine import build_engine
from loomis.db.migrate import upgrade_to_latest
from loomis.samples.loader import DatabaseNotEmpty, load_samples, read_library


def main() -> None:
    parser = argparse.ArgumentParser(prog="loomis")
    commands = parser.add_subparsers(dest="command")
    commands.add_parser("serve", help="start the API (the default)")
    commands.add_parser("load-samples", help="add sample looms to an empty database")
    command = parser.parse_args().command

    settings = read_settings()
    engine = build_engine(settings.sqlalchemy_url())
    try:
        upgrade_to_latest(engine)
    except OperationalError as error:
        sys.exit(f"loomis could not use its database.\n{error.orig}")

    if command == "load-samples":
        add_samples(engine)
    else:
        uvicorn.run(create_app(engine), host=settings.host, port=settings.port)


def read_settings() -> Settings:
    try:
        return Settings()
    except ValidationError as error:
        problems = "\n".join(
            f"  LOOMIS_{'_'.join(map(str, e['loc'])).upper()}: {e['msg']}"
            for e in error.errors()
        )
        sys.exit(f"loomis settings are missing or wrong. See .env.example.\n{problems}")


def add_samples(engine: Engine) -> None:
    library = read_library()
    try:
        # One transaction: all the samples are added, or none are.
        with Session(engine) as session, session.begin():
            load_samples(session, library)
    except DatabaseNotEmpty:
        sys.exit("Nothing was added: this database already has looms or strands.")
    print(f"Added {len(library.looms)} looms and {len(library.strands)} strands.")
