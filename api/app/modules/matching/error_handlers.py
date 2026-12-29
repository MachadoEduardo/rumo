from fastapi import status

from app.core.errors import answer_with
from app.modules.matching.links import AnalysisInProgressError
from app.modules.matching.service import (
    MAX_DEMO_MATCHES,
    DemoMatchLimitError,
    MatchNotFailedError,
    NotAGapError,
    ResumeNotConfirmedError,
)

ERROR_HANDLERS = {
    DemoMatchLimitError: answer_with(
        status.HTTP_429_TOO_MANY_REQUESTS,
        "demo_match_limit",
        f"Esta conta de demonstração chegou ao limite de {MAX_DEMO_MATCHES} análises.",
    ),
    ResumeNotConfirmedError: answer_with(
        status.HTTP_409_CONFLICT,
        "resume_not_confirmed",
        "Confirme os dados deste currículo antes de analisar uma vaga.",
    ),
    MatchNotFailedError: answer_with(
        status.HTTP_409_CONFLICT, "match_not_failed", "Esta análise não falhou."
    ),
    NotAGapError: answer_with(
        status.HTTP_422_UNPROCESSABLE_CONTENT,
        "item_not_a_gap",
        "Só dá para responder a um requisito que falta ou é atendido em parte.",
    ),
    AnalysisInProgressError: answer_with(
        status.HTTP_409_CONFLICT,
        "execution_in_progress",
        "Há uma análise em andamento. Espere terminar para excluir.",
    ),
}
