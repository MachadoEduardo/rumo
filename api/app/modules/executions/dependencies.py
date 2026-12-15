from collections.abc import Iterator
from contextlib import contextmanager
from typing import Annotated
from uuid import UUID

from fastapi import Depends, status

from app.core.config import Settings, get_settings
from app.core.database import DatabaseSession
from app.core.errors import api_error
from app.core.redis import get_redis_client
from app.integrations.queue.job_queue import JobQueue
from app.integrations.queue.redis_job_queue import RedisJobQueue
from app.modules.auth.dependencies import CurrentUser
from app.modules.executions.models import AgentExecution
from app.modules.executions.service import (
    ExecutionInProgressError,
    QueueUnavailableError,
    find_user_execution,
)


def get_job_queue() -> JobQueue:
    return RedisJobQueue(get_redis_client())


JobQueueDependency = Annotated[JobQueue, Depends(get_job_queue)]


def get_owned_execution(
    execution_id: UUID, current_user: CurrentUser, db: DatabaseSession
) -> AgentExecution:
    # Someone else's execution answers exactly like a missing one, so ids cannot be probed.
    execution = find_user_execution(db, current_user.id, execution_id)
    if execution is None:
        raise api_error(
            status.HTTP_404_NOT_FOUND, "execution_not_found", "Não encontramos essa análise."
        )
    return execution


OwnedExecution = Annotated[AgentExecution, Depends(get_owned_execution)]


def require_development(settings: Annotated[Settings, Depends(get_settings)]) -> None:
    if settings.app_env == "production":
        raise api_error(status.HTTP_404_NOT_FOUND, "not_found", "Rota não encontrada.")


@contextmanager
def start_errors_as_http() -> Iterator[None]:
    """Every route that starts an execution answers these two failures the same way."""
    try:
        yield
    except ExecutionInProgressError as error:
        raise api_error(
            status.HTTP_409_CONFLICT,
            "execution_in_progress",
            "Você já tem uma análise em andamento. Espere ela terminar para começar outra.",
        ) from error
    except QueueUnavailableError as error:
        raise api_error(
            status.HTTP_503_SERVICE_UNAVAILABLE,
            "queue_unavailable",
            "Não deu para começar a análise agora. Tente de novo em instantes.",
        ) from error
