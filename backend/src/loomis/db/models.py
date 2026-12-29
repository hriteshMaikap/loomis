"""The tables, as designed in docs/data-model.md."""

from datetime import datetime

from sqlalchemy import (
    ARRAY,
    BigInteger,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Identity,
    Index,
    MetaData,
    Text,
    func,
    text,
)
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    # Predictable names, so a later migration can refer to any constraint.
    metadata = MetaData(
        naming_convention={
            "pk": "%(table_name)s_pkey",
            "fk": "%(table_name)s_%(column_0_name)s_fkey",
            "ck": "%(table_name)s_%(constraint_name)s_check",
        }
    )
    type_annotation_map = {
        int: BigInteger,
        str: Text,
        datetime: DateTime(timezone=True),
        list[str]: ARRAY(Text),
    }


class Timestamps:
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        server_default=func.now(), onupdate=func.now()
    )


class Loom(Timestamps, Base):
    __tablename__ = "looms"
    __table_args__ = (CheckConstraint("btrim(name) <> ''", name="name"),)

    id: Mapped[int] = mapped_column(Identity(always=True), primary_key=True)
    name: Mapped[str]
    goal: Mapped[str] = mapped_column(server_default="")
    problem: Mapped[str] = mapped_column(server_default="")
    limits: Mapped[list[str]] = mapped_column(server_default=text("'{}'"))
    archived_at: Mapped[datetime | None]


class Strand(Timestamps, Base):
    __tablename__ = "strands"
    __table_args__ = (
        CheckConstraint(
            "kind IN ('paper', 'note', 'article', 'social', 'media')", name="kind"
        ),
        CheckConstraint("btrim(title) <> ''", name="title"),
    )

    id: Mapped[int] = mapped_column(Identity(always=True), primary_key=True)
    kind: Mapped[str]
    title: Mapped[str]
    content: Mapped[str]
    source_label: Mapped[str] = mapped_column(server_default="")
    source_url: Mapped[str | None]


class LoomStrand(Base):
    """A strand's place in one loom, and what it means there."""

    __tablename__ = "loom_strands"
    __table_args__ = (
        CheckConstraint("added_by IN ('me', 'loomis')", name="added_by"),
        # The primary key serves "strands in this loom"; this serves the reverse.
        Index("loom_strands_strand_id_idx", "strand_id"),
    )

    loom_id: Mapped[int] = mapped_column(
        ForeignKey("looms.id", ondelete="CASCADE"), primary_key=True
    )
    strand_id: Mapped[int] = mapped_column(
        ForeignKey("strands.id", ondelete="CASCADE"), primary_key=True
    )
    takeaway: Mapped[str | None]
    added_by: Mapped[str] = mapped_column(server_default="me")
    added_at: Mapped[datetime] = mapped_column(server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        server_default=func.now(), onupdate=func.now()
    )
