from fastapi import Request, status
from fastapi.responses import JSONResponse

from app.core.errors import answer_with
from app.modules.executions.service import ExecutionInProgressError, QueueUnavailableError


async def answer_execution_in_progress(
    request: Request, error: ExecutionInProgressError
) -> JSONResponse:
    detail: dict[str, object] = {
        "code": "execution_in_progress",
        "message": (
            "Já há uma leitura ou análise em andamento. Espere ela terminar e tente de novo."
        ),
    }
    if error.active is not None:
        detail["active_execution"] = error.active.model_dump(mode="json")
    return JSONResponse({"detail": detail}, status.HTTP_409_CONFLICT)


# Every route that starts an execution answers these two failures the same way.
ERROR_HANDLERS = {
    ExecutionInProgressError: answer_execution_in_progress,
    QueueUnavailableError: answer_with(
        status.HTTP_503_SERVICE_UNAVAILABLE,
        "queue_unavailable",
        "Não deu para começar agora. Tente de novo em instantes.",
    ),
}
