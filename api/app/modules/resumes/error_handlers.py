from fastapi import Request, status
from fastapi.responses import JSONResponse

from app.core.errors import answer_with, error_response
from app.integrations.storage.file_storage import StorageError
from app.modules.resumes.documents import RejectedFileError
from app.modules.resumes.service import (
    ResumeAlreadyImportedError,
    ResumeBeingImportedError,
    ResumeNotImportedError,
    UploadedFileUnavailableError,
)

REJECTED_FILE_ANSWERS = {
    "file_too_large": (
        status.HTTP_413_CONTENT_TOO_LARGE,
        "O arquivo passa de 5 MB. Envie uma versão menor.",
    ),
    "unsupported_file_type": (
        status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
        "Envie o currículo em PDF ou DOCX.",
    ),
    "too_many_pages": (
        status.HTTP_422_UNPROCESSABLE_CONTENT,
        "O PDF tem mais de 5 páginas. Envie uma versão mais curta.",
    ),
    "unreadable_file": (
        status.HTTP_422_UNPROCESSABLE_CONTENT,
        "Não deu para abrir o arquivo. Confira se ele abre no seu computador e se não tem senha.",
    ),
}


async def answer_rejected_file(request: Request, error: RejectedFileError) -> JSONResponse:
    status_code, message = REJECTED_FILE_ANSWERS[error.code]
    return error_response(status_code, error.code, message)


ERROR_HANDLERS = {
    RejectedFileError: answer_rejected_file,
    StorageError: answer_with(
        status.HTTP_503_SERVICE_UNAVAILABLE,
        "storage_unavailable",
        "Não deu para guardar o arquivo agora. Tente de novo em instantes.",
    ),
    UploadedFileUnavailableError: answer_with(
        status.HTTP_503_SERVICE_UNAVAILABLE,
        "storage_unavailable",
        "Não deu para buscar o arquivo agora. Tente de novo em instantes.",
    ),
    ResumeNotImportedError: answer_with(
        status.HTTP_409_CONFLICT,
        "resume_not_imported",
        "Este currículo ainda não foi lido. Espere a leitura terminar para revisar.",
    ),
    ResumeAlreadyImportedError: answer_with(
        status.HTTP_409_CONFLICT, "resume_already_imported", "Este currículo já foi lido."
    ),
    ResumeBeingImportedError: answer_with(
        status.HTTP_409_CONFLICT,
        "execution_in_progress",
        "Este currículo está sendo lido. Espere a leitura terminar para excluir.",
    ),
}
