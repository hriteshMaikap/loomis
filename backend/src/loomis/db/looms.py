"""Reads looms from PostgreSQL."""

from collections.abc import Sequence

from sqlalchemy import Engine, func, select

from loomis.db.models import Loom, LoomStrand
from loomis.looms.catalog import LoomOverview


class DatabaseLoomCatalog:
    def __init__(self, engine: Engine) -> None:
        self._engine = engine

    def overviews(self) -> Sequence[LoomOverview]:
        # Activity is adding a strand, or editing the loom or a takeaway in it.
        # PostgreSQL's greatest() ignores NULL, so an empty loom uses its own date.
        last_activity = func.greatest(
            Loom.updated_at, func.max(LoomStrand.updated_at)
        ).label("last_activity")
        query = (
            select(
                Loom.id,
                Loom.name,
                Loom.goal,
                func.count(LoomStrand.strand_id).label("strand_count"),
                last_activity,
            )
            .outerjoin(LoomStrand, LoomStrand.loom_id == Loom.id)
            .where(Loom.archived_at.is_(None))
            .group_by(Loom.id)
            .order_by(last_activity.desc(), Loom.id.desc())
        )
        with self._engine.connect() as connection:
            return [
                LoomOverview.model_validate(row) for row in connection.execute(query)
            ]
