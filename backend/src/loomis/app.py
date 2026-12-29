"""Puts the application together. Concrete parts are chosen here and nowhere else."""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, status
from fastapi.responses import JSONResponse
from sqlalchemy import Engine
from sqlalchemy.exc import OperationalError

from loomis.db.health import DatabaseHealthCheck
from loomis.db.looms import DatabaseLoomCatalog, DatabaseLoomStore
from loomis.health import health_router
from loomis.looms.router import looms_router


def database_unavailable(_: Request, __: Exception) -> JSONResponse:
    """Tell a stopped database apart from a mistake in loomis."""
    return JSONResponse(
        {"detail": "The database isn't answering."},
        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
    )


def create_app(engine: Engine) -> FastAPI:
    @asynccontextmanager
    async def lifespan(_: FastAPI) -> AsyncIterator[None]:
        yield
        engine.dispose()

    app = FastAPI(title="loomis", lifespan=lifespan)
    app.add_exception_handler(OperationalError, database_unavailable)
    app.include_router(health_router([DatabaseHealthCheck(engine)]))
    app.include_router(
        looms_router(DatabaseLoomCatalog(engine), DatabaseLoomStore(engine))
    )
    return app
