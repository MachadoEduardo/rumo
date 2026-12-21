"""What the API does with a saved job and its requirements."""

from uuid import UUID

from sqlmodel import Session, col, select

from app.modules.jobs.models import JobOpportunity, JobRequirement
from app.modules.jobs.schemas import JobDetail, JobUpdate, RequirementPublic, RequirementUpdate
from app.modules.matching.links import mark_match_executions_for_deletion
from app.shared.clock import utc_now


def find_user_job(db: Session, user_id: UUID, job_id: UUID) -> JobOpportunity | None:
    job = db.get(JobOpportunity, job_id)
    if job is None or job.user_id != user_id:
        return None
    return job


def describe_job(db: Session, job: JobOpportunity) -> JobDetail:
    query = (
        select(JobRequirement)
        .where(JobRequirement.job_id == job.id)
        .order_by(col(JobRequirement.position))
    )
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
            for requirement in db.exec(query)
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
