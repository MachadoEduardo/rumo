from fastapi import status

from app.core.errors import answer_with
from app.modules.executions.service import ExecutionInProgressError, QueueUnavailableError

# Every route that starts an execution answers these two failures the same way.
ERROR_HANDLERS = {
    ExecutionInProgressError: answer_with(
        status.HTTP_409_CONFLICT,
        "execution_in_progress",
        "Já há uma leitura ou análise em andamento. Espere ela terminar e tente de novo.",
    ),
    QueueUnavailableError: answer_with(
        status.HTTP_503_SERVICE_UNAVAILABLE,
        "queue_unavailable",
        "Não deu para começar agora. Tente de novo em instantes.",
    ),
}
