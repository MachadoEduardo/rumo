import logging
import uuid
from pathlib import PurePath

from sqlmodel import Session, col, select

from app.agents.resume_parser.contract import ParsedResume
from app.integrations.queue.job_queue import JobQueue
from app.integrations.storage.file_storage import FileStorage, StorageError
from app.modules.executions.models import (
    ACTIVE_EXECUTION_STATUSES,
    AgentExecution,
    ExecutionStatus,
)
from app.modules.executions.service import (
    ExecutionInProgressError,
    QueueUnavailableError,
    describe_active,
    describe_execution,
    start_execution,
)
from app.modules.resumes.documents import check_file
from app.modules.resumes.extraction_checks import skills_with_evidence
from app.modules.resumes.import_flow import RESUME_IMPORT
from app.modules.resumes.linked_analyses import get_linked_analyses
from app.modules.resumes.models import Resume, ResumeFileType
from app.modules.resumes.schemas import (
    ResumeDetail,
    ResumeStatus,
    ResumeSummary,
    ReviewedResume,
)
from app.shared.clock import utc_now
from app.shared.file_download import remove_forbidden_characters

logger = logging.getLogger(__name__)

DEFAULT_TITLE = "Currículo"
MAX_TITLE_LENGTH = 120


class ResumeNotImportedError(Exception):
    """There is nothing to review yet."""


class ResumeBeingImportedError(Exception):
    """Deleting now would pull the resume from under the worker."""


class ResumeAlreadyImportedError(Exception):
    """Importing again would replace an extraction that worked."""


class UploadedFileUnavailableError(Exception):
    """The storage did not return the file the person uploaded."""


def title_from(file_name: str | None) -> str:
    stem = PurePath(file_name or "").stem
    printable = "".join(character for character in stem if character.isprintable())
    return printable.strip()[:MAX_TITLE_LENGTH] or DEFAULT_TITLE


def discard_file(storage: FileStorage, key: str) -> None:
    try:
        storage.delete(key)
    except StorageError:
        logger.exception("File %s has no resume and could not be deleted", key)


def file_key_for(user_id: uuid.UUID, resume_id: uuid.UUID, file_type: str) -> str:
    return f"resumes/{user_id}/{resume_id}.{file_type}"


def new_confirmed_resume(
    user_id: uuid.UUID, title: str, file_type: ResumeFileType, content: ParsedResume
) -> Resume:
    """A resume that needs no import, not saved yet. The caller stores the file under its key."""
    resume_id = uuid.uuid7()
    return Resume(
        id=resume_id,
        user_id=user_id,
        title=title,
        file_key=file_key_for(user_id, resume_id, file_type),
        file_type=file_type,
        confirmed_content=content.model_dump(mode="json"),
        confirmed_at=utc_now(),
    )


def list_file_keys(db: Session, user_ids: list[uuid.UUID]) -> list[str]:
    query = select(Resume.file_key).where(col(Resume.user_id).in_(user_ids))
    return list(db.exec(query))


def upload_resume(
    db: Session,
    queue: JobQueue,
    storage: FileStorage,
    user_id: uuid.UUID,
    file_name: str | None,
    content: bytes,
) -> Resume:
    """Store the file, save the resume and start importing it. The storage, the database and
    the queue share no transaction, so a failure undoes the steps already taken."""
    file_type = check_file(content)
    resume_id = uuid.uuid7()
    file_key = file_key_for(user_id, resume_id, file_type)
    execution = AgentExecution(user_id=user_id, flow_type=RESUME_IMPORT)
    resume = Resume(
        id=resume_id,
        user_id=user_id,
        title=title_from(file_name),
        file_key=file_key,
        file_type=file_type,
        import_execution_id=execution.id,
    )

    storage.put(file_key, content)
    try:
        db.add(resume)
        start_execution(db, queue, execution)
    except QueueUnavailableError:
        db.delete(resume)
        db.commit()
        discard_file(storage, file_key)
        raise
    except Exception:
        discard_file(storage, file_key)
        raise
    return resume


def find_user_resume(db: Session, user_id: uuid.UUID, resume_id: uuid.UUID) -> Resume | None:
    resume = db.get(Resume, resume_id)
    if resume is None or resume.user_id != user_id:
        return None
    return resume


def read_uploaded_file(storage: FileStorage, resume: Resume) -> bytes:
    try:
        return storage.get(resume.file_key)
    except StorageError as error:
        logger.exception("The file of resume %s could not be read", resume.id)
        raise UploadedFileUnavailableError from error


def uploaded_file_name(resume: Resume) -> str:
    return remove_forbidden_characters(resume.title) or DEFAULT_TITLE


def import_execution(db: Session, resume: Resume) -> AgentExecution | None:
    if resume.import_execution_id is None:
        return None
    return db.get(AgentExecution, resume.import_execution_id)


def status_of(resume: Resume, execution_status: str | None) -> ResumeStatus:
    if execution_status in ACTIVE_EXECUTION_STATUSES:
        return ResumeStatus.IMPORTING
    if resume.confirmed_at is not None:
        return ResumeStatus.CONFIRMED
    if execution_status == ExecutionStatus.SUCCEEDED:
        return ResumeStatus.READY_FOR_REVIEW
    return ResumeStatus.IMPORT_FAILED


def list_resumes(db: Session, user_id: uuid.UUID) -> list[ResumeSummary]:
    query = (
        select(Resume, AgentExecution.status)
        .outerjoin(AgentExecution, col(Resume.import_execution_id) == col(AgentExecution.id))
        .where(Resume.user_id == user_id)
        .order_by(col(Resume.created_at).desc())
    )
    rows = db.exec(query).all()
    match_counts = get_linked_analyses().count_by_resume(db, [resume.id for resume, _ in rows])
    return [
        ResumeSummary(
            id=resume.id,
            title=resume.title,
            file_type=resume.file_type,
            created_at=resume.created_at,
            status=status_of(resume, execution_status),
            match_count=match_counts.get(resume.id, 0),
            confirmed_at=resume.confirmed_at,
        )
        for resume, execution_status in rows
    ]


def describe_resume(db: Session, resume: Resume) -> ResumeDetail:
    execution = import_execution(db, resume)
    match_counts = get_linked_analyses().count_by_resume(db, [resume.id])
    return ResumeDetail(
        id=resume.id,
        title=resume.title,
        file_type=resume.file_type,
        created_at=resume.created_at,
        status=status_of(resume, execution.status if execution else None),
        match_count=match_counts.get(resume.id, 0),
        execution=describe_execution(db, execution) if execution else None,
        extraction=resume.extraction,
        confirmed_content=resume.confirmed_content,
        confirmed_at=resume.confirmed_at,
    )


def confirm_content(db: Session, resume: Resume, reviewed: ReviewedResume) -> None:
    """Replace what was confirmed before. The original extraction stays as it was, to measure
    how well the Resume Parser did."""
    if resume.extraction is None:
        raise ResumeNotImportedError
    content: ParsedResume = reviewed.model_copy(
        update={
            # An edit may have removed the job or the project that proved a skill.
            "skills": skills_with_evidence(reviewed),
            # The person has just settled them, and their positions may no longer match.
            "extraction_warnings": [],
        }
    )
    resume.confirmed_content = content.model_dump(mode="json")
    resume.confirmed_at = utc_now()
    db.add(resume)
    db.commit()


def import_again(db: Session, queue: JobQueue, resume: Resume) -> None:
    failed = import_execution(db, resume)
    if failed is not None and failed.status in ACTIVE_EXECUTION_STATUSES:
        raise ExecutionInProgressError(describe_active(db, failed))
    if resume.extraction is not None:
        raise ResumeAlreadyImportedError

    execution = AgentExecution(user_id=resume.user_id, flow_type=RESUME_IMPORT)
    resume.import_execution_id = execution.id
    db.add(resume)
    if failed is not None:
        # Its calls hold the resume's text, so each resume keeps a single execution and
        # deleting the resume leaves no copy behind.
        db.delete(failed)
    start_execution(db, queue, execution)


def delete_resume(db: Session, storage: FileStorage, resume: Resume) -> None:
    execution = import_execution(db, resume)
    if execution is not None and execution.status in ACTIVE_EXECUTION_STATUSES:
        raise ResumeBeingImportedError
    file_key = resume.file_key
    get_linked_analyses().mark_for_deletion(db, resume.id)
    db.delete(resume)
    if execution is not None:
        db.delete(execution)
    db.commit()
    discard_file(storage, file_key)
