"""The tests run the real loomis command against a real PostgreSQL database."""

import os
import socket
import subprocess
import sys
import time
from collections.abc import Callable, Iterator, Sequence
from pathlib import Path

import httpx
import pytest
from pydantic import SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy import Engine, text

from loomis.config import Settings
from loomis.db.engine import build_engine
from loomis.db.looms import DatabaseLoomCatalog
from loomis.looms.catalog import LoomOverview

COMMAND = Path(sys.executable).parent / "loomis"


class TestSettings(BaseSettings):
    model_config = SettingsConfigDict(
        env_prefix="LOOMIS_", env_file=".env", extra="ignore"
    )
    test_database_url: SecretStr


@pytest.fixture(scope="session")
def database_url() -> str:
    return TestSettings().test_database_url.get_secret_value()


@pytest.fixture
def database(database_url: str) -> Iterator[Engine]:
    """An empty database. Emptying is why the name must end in _test."""
    url = Settings(database_url=SecretStr(database_url)).sqlalchemy_url()
    if not (url.database or "").endswith("_test"):
        pytest.exit(f"Refusing to empty '{url.database}': its name must end in _test.")
    engine = build_engine(url)
    with engine.begin() as connection:
        connection.execute(text("DROP SCHEMA public CASCADE"))
        connection.execute(text("CREATE SCHEMA public"))
    yield engine
    engine.dispose()


@pytest.fixture
def home(database: Engine) -> Callable[[], Sequence[LoomOverview]]:
    """What the home page would show right now."""
    return DatabaseLoomCatalog(database).overviews


@pytest.fixture
def load_samples(database_url: str) -> Callable[[], subprocess.CompletedProcess[str]]:
    def run() -> subprocess.CompletedProcess[str]:
        return subprocess.run(
            [COMMAND, "load-samples"],
            env=os.environ | {"LOOMIS_DATABASE_URL": database_url},
            capture_output=True,
            text=True,
            timeout=60,
        )

    return run


@pytest.fixture
def start_loomis(database_url: str, tmp_path: Path) -> Iterator[Callable[[], "Running"]]:
    started: list[Running] = []

    def start() -> Running:
        running = Running(database_url, tmp_path / f"loomis-{len(started)}.log")
        started.append(running)
        running.wait_until_ready()
        return running

    yield start
    for running in started:
        running.stop()


class Running:
    """One run of the loomis command."""

    def __init__(self, database_url: str, log: Path) -> None:
        with socket.socket() as free:
            free.bind(("127.0.0.1", 0))
            port = free.getsockname()[1]
        self.url = f"http://127.0.0.1:{port}"
        self._log = log
        with log.open("w") as output:
            self._process = subprocess.Popen(
                [COMMAND],
                env=os.environ
                | {"LOOMIS_DATABASE_URL": database_url, "LOOMIS_PORT": str(port)},
                stdout=output,
                stderr=subprocess.STDOUT,
            )

    def wait_until_ready(self) -> None:
        deadline = time.monotonic() + 30
        while time.monotonic() < deadline:
            if self._process.poll() is not None:
                break
            try:
                httpx.get(f"{self.url}/health", timeout=10)
                return
            except httpx.TransportError:
                time.sleep(0.1)
        pytest.fail(f"loomis did not start:\n{self._log.read_text()}")

    def stop(self) -> None:
        self._process.terminate()
        self._process.wait(timeout=10)
