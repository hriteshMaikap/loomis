"""Looms in PostgreSQL."""

from collections import defaultdict
from collections.abc import Sequence
from typing import Any

from sqlalchemy import Connection, Engine, Update, func, insert, select, update

from loomis.db.models import Loom, LoomStrand, Strand
from loomis.looms.catalog import LoomOverview, Thread
from loomis.looms.store import LoomDetails, LoomEdit, NewLoom

THREADS_PER_LOOM = 24


class DatabaseLoomCatalog:
    def __init__(self, engine: Engine) -> None:
        self._engine = engine

    def overviews(self, *, archived: bool = False) -> Sequence[LoomOverview]:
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
            .where(Loom.archived_at.is_not(None) if archived else Loom.archived_at.is_(None))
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


class DatabaseLoomStore:
    _details = (
        Loom.id,
        Loom.name,
        Loom.goal,
        Loom.problem,
        Loom.limits,
        Loom.archived_at,
    )

    def __init__(self, engine: Engine) -> None:
        self._engine = engine

    def create(self, loom: NewLoom) -> LoomDetails:
        statement = insert(Loom).values(**loom.model_dump()).returning(*self._details)
        with self._engine.begin() as connection:
            return LoomDetails(**connection.execute(statement).mappings().one())

    def get(self, loom_id: int) -> LoomDetails | None:
        with self._engine.connect() as connection:
            row = (
                connection.execute(select(*self._details).where(Loom.id == loom_id))
                .mappings()
                .one_or_none()
            )
        return LoomDetails(**row) if row else None

    def edit(self, loom_id: int, edit: LoomEdit) -> LoomDetails | None:
        changes = edit.model_dump(exclude_unset=True)
        # Saving nothing isn't activity.
        if not changes:
            return self.get(loom_id)
        return self._change(self._loom(loom_id).values(**changes))

    def archive(self, loom_id: int) -> LoomDetails | None:
        # Archiving twice keeps the first date.
        return self._file(loom_id, func.coalesce(Loom.archived_at, func.now()))

    def restore(self, loom_id: int) -> LoomDetails | None:
        return self._file(loom_id, None)

    def _file(self, loom_id: int, archived_at: Any) -> LoomDetails | None:
        # Filing a loom isn't working on it, so its last activity stays the same.
        return self._change(
            self._loom(loom_id).values(
                archived_at=archived_at, updated_at=Loom.updated_at
            )
        )

    def _loom(self, loom_id: int) -> Update:
        return update(Loom).where(Loom.id == loom_id)

    def _change(self, statement: Update) -> LoomDetails | None:
        with self._engine.begin() as connection:
            row = (
                connection.execute(statement.returning(*self._details))
                .mappings()
                .one_or_none()
            )
        return LoomDetails(**row) if row else None
