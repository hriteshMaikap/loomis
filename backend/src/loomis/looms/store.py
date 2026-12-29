"""One loom at a time: creating it, reading it and changing it."""

from typing import Annotated, Protocol

from pydantic import AwareDatetime, BaseModel, StringConstraints

LoomName = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)
]
Line = Annotated[str, StringConstraints(strip_whitespace=True)]
Limit = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]


class NewLoom(BaseModel):
    name: LoomName
    goal: Line = ""


class LoomEdit(BaseModel):
    """Only the fields that were sent are changed. The defaults are never saved."""

    name: LoomName = ""
    goal: Line = ""
    problem: Line = ""
    limits: list[Limit] = []


class LoomDetails(BaseModel):
    id: int
    name: str
    goal: str
    problem: str
    limits: list[str]
    archived_at: AwareDatetime | None


class LoomStore(Protocol):
    """Every method that takes an id answers None when there is no such loom."""

    def create(self, loom: NewLoom) -> LoomDetails: ...

    def get(self, loom_id: int) -> LoomDetails | None: ...

    def edit(self, loom_id: int, edit: LoomEdit) -> LoomDetails | None: ...

    def archive(self, loom_id: int) -> LoomDetails | None: ...

    def restore(self, loom_id: int) -> LoomDetails | None: ...
