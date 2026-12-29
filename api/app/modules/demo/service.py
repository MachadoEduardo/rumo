"""Temporary accounts of the public demonstration, born with a fictional resume and job."""

from datetime import timedelta
from pathlib import Path
from uuid import UUID

from sqlmodel import Session

from app.agents.resume_parser.contract import ParsedResume
from app.integrations.queue.job_queue import JobQueue
from app.integrations.storage.file_storage import FileStorage
from app.modules.auth.models import User
from app.modules.auth.service import count_demo_users, lock_demo_users, new_demo_user
from app.modules.executions.service import QueueUnavailableError
from app.modules.matching.reading import summaries
from app.modules.matching.service import create_match
from app.modules.resumes.models import ResumeFileType
from app.modules.resumes.service import discard_file, list_file_keys, new_confirmed_resume
from app.shared.clock import utc_now

# The resume and the job have recorded answers. Changing either one means recording again.
EXAMPLE_DIR = Path(__file__).parent / "example"
EXAMPLE_RESUME_TITLE = "Currículo de exemplo"
DEMO_ACCOUNT_LIFETIME = timedelta(hours=24)
MAX_DEMO_ACCOUNTS = 300
# Each new visitor deletes a few, so no request gets slow and no scheduled task is needed.
MAX_DELETIONS_PER_START = 20


class DemoFullError(Exception):
    pass


def find_latest_match_id(db: Session, user: User) -> UUID | None:
    """The analysis a returning visitor goes back to. None for an account that is not of the
    demonstration or has no analysis left."""
    if not user.is_demo:
        return None
    latest = summaries(db, user.id, limit=1)
    return latest[0].id if latest else None


def delete_expired_accounts(db: Session, storage: FileStorage) -> None:
    created_before = utc_now() - DEMO_ACCOUNT_LIFETIME
    users = lock_demo_users(db, created_before, MAX_DELETIONS_PER_START)
    file_keys = list_file_keys(db, [user.id for user in users])
    for user in users:
        # The database takes the resumes, jobs, analyses and executions along.
        db.delete(user)
    db.commit()
    for file_key in file_keys:
        discard_file(storage, file_key)


def create_demo_account(db: Session, queue: JobQueue, storage: FileStorage) -> tuple[User, UUID]:
    """Returns the account and its first analysis. The storage, the database and the queue
    share no transaction, so a failure undoes the steps already taken."""
    delete_expired_accounts(db, storage)
    if count_demo_users(db, utc_now() - DEMO_ACCOUNT_LIFETIME) >= MAX_DEMO_ACCOUNTS:
        raise DemoFullError

    resume_content = (EXAMPLE_DIR / "resume.json").read_text(encoding="utf-8")
    job_text = (EXAMPLE_DIR / "job.txt").read_text(encoding="utf-8")
    user = new_demo_user()
    resume = new_confirmed_resume(
        user.id,
        EXAMPLE_RESUME_TITLE,
        ResumeFileType.PDF,
        ParsedResume.model_validate_json(resume_content),
    )
    # Read now: once the account is deleted, the resume object can no longer be loaded.
    file_key = resume.file_key

    storage.put(file_key, (EXAMPLE_DIR / "resume.pdf").read_bytes())
    try:
        db.add(user)
        db.flush()
        db.add(resume)
        db.flush()
        match = create_match(db, queue, resume, job_text=job_text)
    except QueueUnavailableError:
        # The account and the resume were already committed with the analysis.
        db.delete(user)
        db.commit()
        discard_file(storage, file_key)
        raise
    except Exception:
        db.rollback()
        discard_file(storage, file_key)
        raise
    return user, match.id
