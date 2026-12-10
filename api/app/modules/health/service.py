import logging
from collections.abc import Callable
from dataclasses import dataclass

from app.core.database import check_database_connection
from app.core.redis import check_redis_connection
from app.integrations.storage.s3_client import check_storage_connection
from app.modules.health.schemas import DependencyStatus, HealthResponse

logger = logging.getLogger(__name__)

ConnectionCheck = Callable[[], None]


@dataclass(frozen=True)
class DependencyChecks:
    database: ConnectionCheck
    redis: ConnectionCheck
    storage: ConnectionCheck


def get_dependency_checks() -> DependencyChecks:
    return DependencyChecks(
        database=check_database_connection,
        redis=check_redis_connection,
        storage=check_storage_connection,
    )


def run_check(name: str, check: ConnectionCheck) -> DependencyStatus:
    try:
        check()
    except Exception:
        logger.warning("Health check failed for %s", name, exc_info=True)
        return "unavailable"
    return "ok"


def build_health_report(checks: DependencyChecks) -> HealthResponse:
    database = run_check("database", checks.database)
    redis = run_check("redis", checks.redis)
    storage = run_check("storage", checks.storage)
    all_ok = database == redis == storage == "ok"
    return HealthResponse(
        status="ok" if all_ok else "degraded",
        database=database,
        redis=redis,
        storage=storage,
    )
