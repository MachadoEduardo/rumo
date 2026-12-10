from collections.abc import AsyncIterator
from typing import Literal

from fastapi import APIRouter, Depends, Response, status
from fastapi.sse import EventSourceResponse, ServerSentEvent
from pydantic import BaseModel

from app.core.database import DatabaseSession, SessionOpenerDependency
from app.core.errors import api_error
from app.modules.auth.dependencies import CurrentUser
from app.modules.executions.dependencies import (
    JobQueueDependency,
    OwnedExecution,
    require_development,
)
from app.modules.executions.events import execution_events, forbid_proxy_transform
from app.modules.executions.schemas import ExecutionPublic
from app.modules.executions.service import (
    ExecutionInProgressError,
    QueueUnavailableError,
    describe_execution,
    find_active_execution,
    start_execution,
)

router = APIRouter(prefix="/executions", tags=["executions"])


class DemoExecutionRequest(BaseModel):
    outcome: Literal["success", "fail_once", "fail"] = "success"


@router.post(
    "/demo",
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_development)],
)
def start_demo_execution(
    data: DemoExecutionRequest,
    current_user: CurrentUser,
    db: DatabaseSession,
    queue: JobQueueDependency,
) -> ExecutionPublic:
    try:
        execution = start_execution(db, queue, current_user.id, f"demo.{data.outcome}")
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
    return describe_execution(db, execution)


@router.get(
    "/active",
    response_model=ExecutionPublic,
    responses={status.HTTP_204_NO_CONTENT: {"description": "No active execution"}},
)
def get_active_execution(current_user: CurrentUser, db: DatabaseSession) -> object:
    execution = find_active_execution(db, current_user.id)
    if execution is None:
        return Response(status_code=status.HTTP_204_NO_CONTENT)
    return describe_execution(db, execution)


@router.get("/{execution_id}")
def get_execution(execution: OwnedExecution, db: DatabaseSession) -> ExecutionPublic:
    return describe_execution(db, execution)


@router.get(
    "/{execution_id}/events",
    response_class=EventSourceResponse,
    dependencies=[Depends(forbid_proxy_transform)],
)
async def stream_execution_events(
    execution: OwnedExecution, db: DatabaseSession, open_session: SessionOpenerDependency
) -> AsyncIterator[ServerSentEvent]:
    execution_id = execution.id
    # The request's session would hold a database connection for as long as the stream
    # stays open; the stream reads with short sessions of its own instead.
    db.close()
    async for event in execution_events(execution_id, open_session):
        yield event
