from typing import Annotated

from fastapi import APIRouter, Depends, Response, status

from app.modules.health.schemas import HealthResponse
from app.modules.health.service import (
    DependencyChecks,
    build_health_report,
    get_dependency_checks,
)

router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthResponse)
def read_health(
    response: Response,
    checks: Annotated[DependencyChecks, Depends(get_dependency_checks)],
) -> HealthResponse:
    report = build_health_report(checks)
    if report.status != "ok":
        response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE
    return report
