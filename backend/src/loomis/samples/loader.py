"""Puts the sample looms and strands into an empty database."""

from datetime import datetime, timedelta
from importlib.resources import files

from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from loomis.db.models import Loom, LoomStrand, Strand


class SampleStrand(BaseModel):
    key: str
    kind: str
    title: str
    content: str
    source_label: str
    age_days: int


class SampleLoom(BaseModel):
    name: str
    goal: str
    problem: str
    limits: list[str]
    strands: list[str]


class Library(BaseModel):
    looms: list[SampleLoom]
    strands: list[SampleStrand]


class DatabaseNotEmpty(Exception):
    """Samples would mix with something already saved."""


def read_library() -> Library:
    source = files("loomis.samples").joinpath("library.json")
    return Library.model_validate_json(source.read_text(encoding="utf-8"))


def load_samples(session: Session, library: Library) -> None:
    """Add the library. The caller owns the transaction."""
    if session.scalar(select(Loom.id).limit(1)) or session.scalar(
        select(Strand.id).limit(1)
    ):
        raise DatabaseNotEmpty

    # Ages count back from now, so the samples always look recently used.
    now: datetime = session.scalars(select(func.now())).one()
    saved_at = {s.key: now - timedelta(days=s.age_days) for s in library.strands}

    strands = {
        s.key: Strand(
            kind=s.kind,
            title=s.title,
            content=s.content,
            source_label=s.source_label,
            created_at=saved_at[s.key],
            updated_at=saved_at[s.key],
        )
        for s in library.strands
    }
    session.add_all(strands.values())

    for sample in library.looms:
        # Without explicit dates, every loom would count as active right now.
        started = min(saved_at[key] for key in sample.strands)
        loom = Loom(
            name=sample.name,
            goal=sample.goal,
            problem=sample.problem,
            limits=sample.limits,
            created_at=started,
            updated_at=started,
        )
        session.add(loom)
        session.flush()  # The database hands out the ids that memberships need.
        session.add_all(
            LoomStrand(
                loom_id=loom.id,
                strand_id=strands[key].id,
                added_at=saved_at[key],
                updated_at=saved_at[key],
            )
            for key in sample.strands
        )
