"""The looms API."""

from collections.abc import Sequence

from fastapi import APIRouter

from loomis.looms.catalog import LoomCatalog, LoomOverview


def looms_router(catalog: LoomCatalog) -> APIRouter:
    router = APIRouter(prefix="/api/looms", tags=["looms"])

    @router.get("")
    def list_looms() -> Sequence[LoomOverview]:
        """All looms for the home page, most recently active first."""
        return catalog.overviews()

    return router
