from typing import Annotated
from uuid import UUID

from fastapi import Depends, status

from app.core.database import DatabaseSession
from app.core.errors import api_error
from app.modules.auth.dependencies import CurrentUser
from app.modules.jobs.models import JobOpportunity, JobRequirement
from app.modules.jobs.service import find_user_job


def get_owned_job(job_id: UUID, current_user: CurrentUser, db: DatabaseSession) -> JobOpportunity:
    # Someone else's job answers exactly like a missing one, so ids cannot be probed.
    job = find_user_job(db, current_user.id, job_id)
    if job is None:
        raise api_error(status.HTTP_404_NOT_FOUND, "job_not_found", "Não encontramos essa vaga.")
    return job


OwnedJob = Annotated[JobOpportunity, Depends(get_owned_job)]


def get_job_requirement(requirement_id: UUID, job: OwnedJob, db: DatabaseSession) -> JobRequirement:
    requirement = db.get(JobRequirement, requirement_id)
    if requirement is None or requirement.job_id != job.id:
        raise api_error(
            status.HTTP_404_NOT_FOUND,
            "requirement_not_found",
            "Não encontramos esse requisito.",
        )
    return requirement


OwnedRequirement = Annotated[JobRequirement, Depends(get_job_requirement)]
