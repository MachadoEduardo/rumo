"""What the API does with analyses: create them, retry them and record the answers."""

from uuid import UUID

from sqlmodel import Session, col, func, select

from app.integrations.queue.job_queue import JobQueue
from app.modules.auth.models import User
from app.modules.executions.models import AgentExecution, ExecutionStatus
from app.modules.executions.service import QueueUnavailableError, start_execution
from app.modules.jobs.models import JobOpportunity
from app.modules.jobs.service import add_job, delete_job
from app.modules.matching.analysis_flow import GAPS, MATCH_ANALYZE
from app.modules.matching.models import GapAnswer, JobMatch, JobMatchItem
from app.modules.resumes.models import Resume

# Without a limit, one visitor of the demonstration could fill the database in a loop.
MAX_DEMO_MATCHES = 20


class DemoMatchLimitError(Exception):
    pass


class ResumeNotConfirmedError(Exception):
    pass


class MatchNotFailedError(Exception):
    pass


class NotAGapError(Exception):
    """Only a partial or missing requirement takes an answer."""


def find_user_match(db: Session, user_id: UUID, match_id: UUID) -> JobMatch | None:
    match = db.get(JobMatch, match_id)
    if match is None or db.get_one(JobOpportunity, match.job_id).user_id != user_id:
        return None
    return match


def check_demo_match_limit(db: Session, user: User) -> None:
    if not user.is_demo:
        return
    query = (
        select(func.count())
        .select_from(JobMatch)
        .join(JobOpportunity, col(JobMatch.job_id) == col(JobOpportunity.id))
        .where(JobOpportunity.user_id == user.id)
    )
    if db.exec(query).one() >= MAX_DEMO_MATCHES:
        raise DemoMatchLimitError


def create_match(
    db: Session,
    queue: JobQueue,
    resume: Resume,
    *,
    job: JobOpportunity | None = None,
    job_text: str | None = None,
) -> JobMatch:
    """Job, match and execution are saved in one transaction, and the job is only enqueued
    after it. If the queue fails, what was created here is removed."""
    if resume.confirmed_content is None or resume.confirmed_at is None:
        raise ResumeNotConfirmedError
    is_new_job = job is None
    if job is None:
        job = add_job(db, resume.user_id, job_text or "")
    execution = AgentExecution(user_id=resume.user_id, flow_type=MATCH_ANALYZE)
    match = JobMatch(
        job_id=job.id,
        resume_id=resume.id,
        execution_id=execution.id,
        resume_content=resume.confirmed_content,
        resume_confirmed_at=resume.confirmed_at,
    )
    db.add(match)
    try:
        start_execution(db, queue, execution)
    except QueueUnavailableError:
        # A new job takes its match along; deleting both would race the database's cascade.
        if is_new_job:
            delete_job(db, job)
        else:
            db.delete(match)
            db.commit()
        raise
    return match


def retry_match(db: Session, queue: JobQueue, match: JobMatch) -> None:
    failed = db.get(AgentExecution, match.execution_id) if match.execution_id is not None else None
    if failed is not None and failed.status != ExecutionStatus.FAILED:
        raise MatchNotFailedError
    user_id = db.get_one(JobOpportunity, match.job_id).user_id
    execution = AgentExecution(user_id=user_id, flow_type=MATCH_ANALYZE)
    match.execution_id = execution.id
    db.add(match)
    if failed is not None:
        # Its calls hold the texts, so each match keeps a single execution.
        db.delete(failed)
    start_execution(db, queue, execution)


def answer_gap(db: Session, item: JobMatchItem, answer: GapAnswer | None) -> None:
    if item.classification not in GAPS:
        raise NotAGapError
    item.gap_answer = answer
    db.add(item)
    db.commit()
