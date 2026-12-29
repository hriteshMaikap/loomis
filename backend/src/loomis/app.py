"""Puts the application together. Concrete parts are chosen here and nowhere else."""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from sqlalchemy import Engine

from loomis.db.health import DatabaseHealthCheck
from loomis.health import health_router


def create_app(engine: Engine) -> FastAPI:
    @asynccontextmanager
    async def lifespan(_: FastAPI) -> AsyncIterator[None]:
        yield
        engine.dispose()

    app = FastAPI(title="loomis", lifespan=lifespan)
    app.include_router(health_router([DatabaseHealthCheck(engine)]))
    return app
