from typing import Annotated

from fastapi import APIRouter, Depends, UploadFile, status

from app.core.database import DatabaseSession
from app.core.errors import api_error
from app.integrations.storage.build import get_file_storage
from app.integrations.storage.file_storage import FileStorage, StorageError
from app.modules.auth.dependencies import CurrentUser
from app.modules.executions.dependencies import JobQueueDependency, start_errors_as_http
from app.modules.executions.service import describe_execution
from app.modules.resumes.documents import MAX_FILE_SIZE, RejectedFileError
from app.modules.resumes.schemas import UploadedResume
from app.modules.resumes.service import upload_resume

router = APIRouter(prefix="/resumes", tags=["resumes"])

FileStorageDependency = Annotated[FileStorage, Depends(get_file_storage)]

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
) -> UploadedResume:
    content = file.file.read(MAX_FILE_SIZE + 1)
    try:
        with start_errors_as_http():
            resume, execution = upload_resume(
                db, queue, storage, current_user.id, file.filename, content
            )
    except RejectedFileError as error:
        status_code, message = REJECTED_FILE_ANSWERS[error.code]
        raise api_error(status_code, error.code, message) from error
    except StorageError as error:
        raise api_error(
            status.HTTP_503_SERVICE_UNAVAILABLE,
            "storage_unavailable",
            "Não deu para guardar o arquivo agora. Tente de novo em instantes.",
        ) from error
    return UploadedResume(
        id=resume.id,
        title=resume.title,
        file_type=resume.file_type,
        created_at=resume.created_at,
        execution=describe_execution(db, execution),
    )
