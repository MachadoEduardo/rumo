import logging
import uuid
from pathlib import PurePath

from sqlmodel import Session

from app.integrations.queue.job_queue import JobQueue
from app.integrations.storage.file_storage import FileStorage, StorageError
from app.modules.executions.models import AgentExecution
from app.modules.executions.service import QueueUnavailableError, start_execution
from app.modules.resumes.documents import check_file
from app.modules.resumes.import_flow import RESUME_IMPORT
from app.modules.resumes.models import Resume

logger = logging.getLogger(__name__)

DEFAULT_TITLE = "Currículo"
MAX_TITLE_LENGTH = 120


def title_from(file_name: str | None) -> str:
    stem = PurePath(file_name or "").stem
    printable = "".join(character for character in stem if character.isprintable())
    return printable.strip()[:MAX_TITLE_LENGTH] or DEFAULT_TITLE


def discard_file(storage: FileStorage, key: str) -> None:
    try:
        storage.delete(key)
    except StorageError:
        logger.exception("File %s has no resume and could not be deleted", key)


def upload_resume(
    db: Session,
    queue: JobQueue,
    storage: FileStorage,
    user_id: uuid.UUID,
    file_name: str | None,
    content: bytes,
) -> tuple[Resume, AgentExecution]:
    """Store the file, save the resume and start importing it. The storage, the database and
    the queue share no transaction, so a failure undoes the steps already taken."""
    file_type = check_file(content)
    resume_id = uuid.uuid7()
    file_key = f"resumes/{user_id}/{resume_id}.{file_type}"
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
    return resume, execution
