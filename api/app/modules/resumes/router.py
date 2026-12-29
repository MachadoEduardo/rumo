from fastapi import APIRouter, Depends, Response, UploadFile, status

from app.core.database import DatabaseSession
from app.core.demo_mode import refuse_in_demo
from app.modules.auth.dependencies import CurrentUser
from app.modules.executions.dependencies import JobQueueDependency
from app.modules.resumes.dependencies import FileStorageDependency, OwnedResume
from app.modules.resumes.documents import MAX_FILE_SIZE
from app.modules.resumes.schemas import ResumeDetail, ResumeSummary, ReviewedResume
from app.modules.resumes.service import (
    confirm_content,
    delete_resume,
    describe_resume,
    import_again,
    list_resumes,
    read_uploaded_file,
    upload_resume,
    uploaded_file_name,
)
from app.shared.file_download import build_download_response

router = APIRouter(prefix="/resumes", tags=["resumes"])


@router.post("", status_code=status.HTTP_201_CREATED, dependencies=[Depends(refuse_in_demo)])
def upload(
    file: UploadFile,
    current_user: CurrentUser,
    db: DatabaseSession,
    queue: JobQueueDependency,
    storage: FileStorageDependency,
) -> ResumeDetail:
    content = file.file.read(MAX_FILE_SIZE + 1)
    resume = upload_resume(db, queue, storage, current_user.id, file.filename, content)
    return describe_resume(db, resume)


@router.get("")
def list_all(current_user: CurrentUser, db: DatabaseSession) -> list[ResumeSummary]:
    return list_resumes(db, current_user.id)


@router.get("/{resume_id}")
def read(resume: OwnedResume, db: DatabaseSession) -> ResumeDetail:
    return describe_resume(db, resume)


@router.get("/{resume_id}/file", response_class=Response)
def download_uploaded_file(resume: OwnedResume, storage: FileStorageDependency) -> Response:
    content = read_uploaded_file(storage, resume)
    return build_download_response(content, uploaded_file_name(resume), resume.file_type)


@router.put("/{resume_id}/confirmed-content", dependencies=[Depends(refuse_in_demo)])
def confirm(reviewed: ReviewedResume, resume: OwnedResume, db: DatabaseSession) -> ResumeDetail:
    confirm_content(db, resume, reviewed)
    return describe_resume(db, resume)


@router.post(
    "/{resume_id}/imports",
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(refuse_in_demo)],
)
def retry_import(
    resume: OwnedResume, db: DatabaseSession, queue: JobQueueDependency
) -> ResumeDetail:
    import_again(db, queue, resume)
    return describe_resume(db, resume)


@router.delete("/{resume_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete(resume: OwnedResume, db: DatabaseSession, storage: FileStorageDependency) -> None:
    delete_resume(db, storage, resume)
