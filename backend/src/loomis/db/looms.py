"""Reads looms from PostgreSQL."""

from collections import defaultdict
from collections.abc import Sequence

from sqlalchemy import Connection, Engine, func, select

from loomis.db.models import Loom, LoomStrand, Strand
from loomis.looms.catalog import LoomOverview, Thread

THREADS_PER_LOOM = 24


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
            threads = self._threads(connection)
            return [
                LoomOverview(**row, threads=threads[row["id"]])
                for row in connection.execute(query).mappings()
            ]

    def _threads(self, connection: Connection) -> dict[int, list[Thread]]:
        newest_first = (
            func.row_number()
            .over(
                partition_by=LoomStrand.loom_id,
                order_by=(LoomStrand.added_at.desc(), LoomStrand.strand_id.desc()),
            )
            .label("place")
        )
        ranked = select(
            LoomStrand.loom_id, LoomStrand.strand_id, newest_first
        ).subquery()
        query = (
            select(ranked.c.loom_id, ranked.c.strand_id, Strand.kind)
            .join(Strand, Strand.id == ranked.c.strand_id)
            .where(ranked.c.place <= THREADS_PER_LOOM)
            .order_by(ranked.c.loom_id, ranked.c.place)
        )
        threads: dict[int, list[Thread]] = defaultdict(list)
        for loom_id, strand_id, kind in connection.execute(query):
            threads[loom_id].append(Thread(strand_id=strand_id, kind=kind))
        return threads
