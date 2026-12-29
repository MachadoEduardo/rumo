from fastapi import APIRouter, Depends, status

from app.core.database import DatabaseSession
from app.core.demo_mode import refuse_in_demo
from app.modules.jobs.dependencies import OwnedJob, OwnedRequirement
from app.modules.jobs.schemas import JobDetail, JobUpdate, RequirementUpdate
from app.modules.jobs.service import delete_job, describe_job, update_job, update_requirement

router = APIRouter(prefix="/jobs", tags=["jobs"])


@router.get("/{job_id}")
def read(job: OwnedJob, db: DatabaseSession) -> JobDetail:
    return describe_job(db, job)


@router.patch("/{job_id}", dependencies=[Depends(refuse_in_demo)])
def update(data: JobUpdate, job: OwnedJob, db: DatabaseSession) -> JobDetail:
    update_job(db, job, data)
    return describe_job(db, job)


@router.patch("/{job_id}/requirements/{requirement_id}")
def correct_requirement(
    data: RequirementUpdate,
    job: OwnedJob,
    requirement: OwnedRequirement,
    db: DatabaseSession,
) -> JobDetail:
    update_requirement(db, requirement, data)
    return describe_job(db, job)


@router.delete("/{job_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete(job: OwnedJob, db: DatabaseSession) -> None:
    delete_job(db, job)
