from fastapi import status

from app.core.errors import answer_with
from app.modules.matching.links import AnalysisInProgressError
from app.modules.matching.service import (
    JobTextTooLongError,
    JobTextTooShortError,
    MatchNotFailedError,
    NotAGapError,
    ResumeNotConfirmedError,
)

ERROR_HANDLERS = {
    JobTextTooShortError: answer_with(
        status.HTTP_422_UNPROCESSABLE_CONTENT,
        "job_text_too_short",
        "O texto está curto demais. Cole a descrição completa da vaga.",
    ),
    JobTextTooLongError: answer_with(
        status.HTTP_422_UNPROCESSABLE_CONTENT,
        "job_text_too_long",
        "O texto passa de 15 mil caracteres. Cole só a descrição da vaga.",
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
