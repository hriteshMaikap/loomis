"""Reports whether loomis and the things it depends on are working.

This module knows only the HealthCheck shape, never a concrete dependency.
A new dependency adds a new check and leaves this file alone.
"""

from collections.abc import Sequence
from typing import Protocol

from fastapi import APIRouter, Response, status
from pydantic import BaseModel


class HealthCheck(Protocol):
    @property
    def name(self) -> str: ...

    def is_healthy(self) -> bool:
        """Answer True or False. A failing dependency must not raise."""
        ...


class HealthReport(BaseModel):
    healthy: bool
    checks: dict[str, bool]


def health_router(checks: Sequence[HealthCheck]) -> APIRouter:
    router = APIRouter()

    # A plain def, so FastAPI runs the blocking checks in a worker thread.
    @router.get("/health", responses={503: {"model": HealthReport}})
    def health(response: Response) -> HealthReport:
        results = {check.name: check.is_healthy() for check in checks}
        healthy = all(results.values())
        if not healthy:
            response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE
        return HealthReport(healthy=healthy, checks=results)

    return router
