"""How a job is born, how its requirements are saved and listed, and what the API does with it."""

from uuid import UUID

from sqlmodel import Session, col, select

from app.agents.job_analyst.contract import JobRequirement as ExtractedRequirement
from app.modules.jobs.models import JobOpportunity, JobRequirement, RequirementUncertainty
from app.modules.jobs.schemas import JobDetail, JobUpdate, RequirementPublic, RequirementUpdate
from app.modules.matching.links import mark_match_executions_for_deletion
from app.shared.clock import utc_now

MIN_JOB_TEXT_LENGTH = 200
MAX_JOB_TEXT_LENGTH = 15_000


class JobTextTooShortError(Exception):
    pass


class JobTextTooLongError(Exception):
    pass


def check_job_text(text: str) -> str:
    trimmed = text.strip()
    if len(trimmed) < MIN_JOB_TEXT_LENGTH:
        raise JobTextTooShortError
    if len(trimmed) > MAX_JOB_TEXT_LENGTH:
        raise JobTextTooLongError
    return trimmed


def add_job(db: Session, user_id: UUID, text: str) -> JobOpportunity:
    """The caller commits, so the job is saved together with its first analysis."""
    job = JobOpportunity(user_id=user_id, description=check_job_text(text))
    db.add(job)
    return job


def save_posting_analysis(
    db: Session,
    job: JobOpportunity,
    *,
    title: str | None,
    company: str | None,
    requirements: list[ExtractedRequirement],
    unfound_quotes: set[str],
) -> None:
    """What was read from the posting, for a job without requirements yet. The caller commits."""
    job.title, job.company = title, company
    db.add(job)
    for position, requirement in enumerate(requirements):
        quote_not_found = requirement.source_quote in unfound_quotes
        db.add(
            JobRequirement(
                job_id=job.id,
                position=position,
                uncertain_reason=(
                    RequirementUncertainty.JOB_QUOTE_NOT_FOUND if quote_not_found else None
                ),
                **requirement.model_dump(),
            )
        )


def list_requirements(db: Session, job_id: UUID) -> list[JobRequirement]:
    """In the order of the posting. Removed ones included, because they can be restored."""
    query = (
        select(JobRequirement)
        .where(JobRequirement.job_id == job_id)
        .order_by(col(JobRequirement.position))
    )
    return list(db.exec(query))


def find_user_job(db: Session, user_id: UUID, job_id: UUID) -> JobOpportunity | None:
    job = db.get(JobOpportunity, job_id)
    if job is None or job.user_id != user_id:
        return None
    return job


def describe_job(db: Session, job: JobOpportunity) -> JobDetail:
    return JobDetail(
        id=job.id,
        title=job.title,
        company=job.company,
        description=job.description,
        created_at=job.created_at,
        requirements=[
            RequirementPublic(
                id=requirement.id,
                text=requirement.text,
                source_quote=requirement.source_quote,
                type=requirement.type,
                category=requirement.category,
                min_experience_months=requirement.min_experience_months,
                is_removed=requirement.removed_at is not None,
            )
            for requirement in list_requirements(db, job.id)
        ],
    )


def update_job(db: Session, job: JobOpportunity, update: JobUpdate) -> None:
    for field, value in update.model_dump(exclude_unset=True).items():
        setattr(job, field, value or None)
    db.add(job)
    db.commit()


def update_requirement(db: Session, requirement: JobRequirement, update: RequirementUpdate) -> None:
    """The correction belongs to the job, so it counts for every analysis of it."""
    if update.type is not None:
        requirement.type = update.type
    if update.removed is not None:
        requirement.removed_at = (requirement.removed_at or utc_now()) if update.removed else None
    db.add(requirement)
    db.commit()


def delete_job(db: Session, job: JobOpportunity) -> None:
    mark_match_executions_for_deletion(db, job_id=job.id)
    db.delete(job)
    db.commit()
