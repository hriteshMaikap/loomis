"""What the home page needs to know about looms, wherever they are stored."""

from collections.abc import Sequence
from typing import Protocol

from pydantic import AwareDatetime, BaseModel


class Thread(BaseModel):
    """Enough about a strand to draw it. A shared strand has the same id in each loom."""

    strand_id: int
    kind: str


class LoomOverview(BaseModel):
    id: int
    name: str
    goal: str
    strand_count: int
    last_activity: AwareDatetime
    # The newest strands only: a picture needs no more, and it keeps the reply small.
    threads: list[Thread]


class LoomCatalog(Protocol):
    def overviews(self, *, archived: bool = False) -> Sequence[LoomOverview]:
        """The looms in use, or the archived ones, most recently active first."""
        ...
