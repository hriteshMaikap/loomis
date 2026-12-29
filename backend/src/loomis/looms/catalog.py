"""What the home page needs to know about looms, wherever they are stored."""

from collections.abc import Sequence
from typing import Protocol

from pydantic import AwareDatetime, BaseModel, ConfigDict


class LoomOverview(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    goal: str
    strand_count: int
    last_activity: AwareDatetime


class LoomCatalog(Protocol):
    def overviews(self) -> Sequence[LoomOverview]:
        """Every loom that isn't archived, most recently active first."""
        ...
