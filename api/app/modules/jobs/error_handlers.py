from fastapi import status

from app.core.errors import answer_with
from app.modules.jobs.service import JobTextTooLongError, JobTextTooShortError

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
}
