"""The looms API."""

from collections.abc import Sequence
from typing import Annotated

from fastapi import APIRouter, HTTPException, Path, status

from loomis.looms.catalog import LoomCatalog, LoomOverview
from loomis.looms.store import LoomDetails, LoomEdit, LoomStore, NewLoom

# PostgreSQL's bigint. A larger number can't be a loom, so it is refused up front.
LoomId = Annotated[int, Path(ge=1, le=2**63 - 1)]


def looms_router(catalog: LoomCatalog, store: LoomStore) -> APIRouter:
    router = APIRouter(prefix="/api/looms", tags=["looms"])

    @router.get("")
    def list_looms(archived: bool = False) -> Sequence[LoomOverview]:
        """Looms for the home page, most recently active first."""
        return catalog.overviews(archived=archived)

    @router.post("", status_code=status.HTTP_201_CREATED)
    def create_loom(loom: NewLoom) -> LoomDetails:
        return store.create(loom)

    @router.get("/{loom_id}")
    def read_loom(loom_id: LoomId) -> LoomDetails:
        return found(store.get(loom_id))

    @router.patch("/{loom_id}")
    def edit_loom(loom_id: LoomId, edit: LoomEdit) -> LoomDetails:
        """Change only the fields that are sent."""
        return found(store.edit(loom_id, edit))

    # PUT and DELETE rather than POST: browsers don't let other websites send these.
    @router.put("/{loom_id}/archive")
    def archive_loom(loom_id: LoomId) -> LoomDetails:
        """Take a loom off the home page. Nothing in it is deleted."""
        return found(store.archive(loom_id))

    @router.delete("/{loom_id}/archive")
    def restore_loom(loom_id: LoomId) -> LoomDetails:
        """Bring an archived loom back."""
        return found(store.restore(loom_id))

    return router


def found(loom: LoomDetails | None) -> LoomDetails:
    if loom is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "There is no such loom.")
    return loom
