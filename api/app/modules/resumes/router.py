from fastapi import APIRouter, UploadFile, status

from app.core.database import DatabaseSession
from app.core.errors import api_error
from app.integrations.storage.file_storage import StorageError
from app.modules.auth.dependencies import CurrentUser
from app.modules.executions.dependencies import JobQueueDependency, start_errors_as_http
from app.modules.executions.service import ExecutionInProgressError
from app.modules.resumes.dependencies import FileStorageDependency, OwnedResume
from app.modules.resumes.documents import MAX_FILE_SIZE, RejectedFileError
from app.modules.resumes.schemas import ResumeDetail, ResumeSummary, ReviewedResume
from app.modules.resumes.service import (
    ResumeAlreadyImportedError,
    ResumeNotImportedError,
    confirm_content,
    delete_resume,
    describe_resume,
    import_again,
    list_resumes,
    upload_resume,
)

router = APIRouter(prefix="/resumes", tags=["resumes"])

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


@router.post("", status_code=status.HTTP_201_CREATED)
def upload(
    file: UploadFile,
    current_user: CurrentUser,
    db: DatabaseSession,
    queue: JobQueueDependency,
    storage: FileStorageDependency,
) -> ResumeDetail:
    content = file.file.read(MAX_FILE_SIZE + 1)
    try:
        with start_errors_as_http():
            resume = upload_resume(db, queue, storage, current_user.id, file.filename, content)
    except RejectedFileError as error:
        status_code, message = REJECTED_FILE_ANSWERS[error.code]
        raise api_error(status_code, error.code, message) from error
    except StorageError as error:
        raise api_error(
            status.HTTP_503_SERVICE_UNAVAILABLE,
            "storage_unavailable",
            "Não deu para guardar o arquivo agora. Tente de novo em instantes.",
        ) from error
    return describe_resume(db, resume)


@router.get("")
def list_all(current_user: CurrentUser, db: DatabaseSession) -> list[ResumeSummary]:
    return list_resumes(db, current_user.id)


@router.get("/{resume_id}")
def read(resume: OwnedResume, db: DatabaseSession) -> ResumeDetail:
    return describe_resume(db, resume)


@router.put("/{resume_id}/confirmed-content")
def confirm(reviewed: ReviewedResume, resume: OwnedResume, db: DatabaseSession) -> ResumeDetail:
    try:
        confirm_content(db, resume, reviewed)
    except ResumeNotImportedError as error:
        raise api_error(
            status.HTTP_409_CONFLICT,
            "resume_not_imported",
            "Este currículo ainda não foi lido. Espere a leitura terminar para revisar.",
        ) from error
    return describe_resume(db, resume)


@router.post("/{resume_id}/imports", status_code=status.HTTP_201_CREATED)
def retry_import(
    resume: OwnedResume, db: DatabaseSession, queue: JobQueueDependency
) -> ResumeDetail:
    try:
        with start_errors_as_http():
            import_again(db, queue, resume)
    except ResumeAlreadyImportedError as error:
        raise api_error(
            status.HTTP_409_CONFLICT, "resume_already_imported", "Este currículo já foi lido."
        ) from error
    return describe_resume(db, resume)


@router.delete("/{resume_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete(resume: OwnedResume, db: DatabaseSession, storage: FileStorageDependency) -> None:
    try:
        delete_resume(db, storage, resume)
    except ExecutionInProgressError as error:
        raise api_error(
            status.HTTP_409_CONFLICT,
            "execution_in_progress",
            "Este currículo está sendo lido. Espere a leitura terminar para excluir.",
        ) from error
