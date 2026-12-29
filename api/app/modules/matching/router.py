from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Query, status

from app.core.database import DatabaseSession
from app.core.demo_mode import refuse_in_demo
from app.modules.auth.dependencies import CurrentUser
from app.modules.executions.dependencies import JobQueueDependency
from app.modules.jobs.dependencies import get_owned_job
from app.modules.matching.dependencies import OwnedMatch, OwnedMatchItem
from app.modules.matching.reading import describe_match, job_summaries, summaries
from app.modules.matching.schemas import (
    AnswerRequest,
    JobSummary,
    MatchDetail,
    MatchRequest,
    MatchStatus,
    MatchSummary,
)
from app.modules.matching.service import (
    answer_gap,
    check_demo_match_limit,
    create_match,
    retry_match,
)
from app.modules.resumes.dependencies import get_owned_resume

router = APIRouter(prefix="/matches", tags=["matches"])
# The job list shows the state and the score of an analysis, so it is answered from here: the
# jobs module cannot import this one.
job_list_router = APIRouter(prefix="/jobs", tags=["jobs"])


@router.post("", status_code=status.HTTP_201_CREATED)
def create(
    data: MatchRequest,
    current_user: CurrentUser,
    db: DatabaseSession,
    queue: JobQueueDependency,
) -> MatchDetail:
    # A saved job stays open: only a pasted text could bring something personal.
    if data.job_description is not None:
        refuse_in_demo()
    check_demo_match_limit(db, current_user)
    resume = get_owned_resume(data.resume_id, current_user, db)
    job = get_owned_job(data.job_id, current_user, db) if data.job_id else None
    match = create_match(db, queue, resume, job=job, job_text=data.job_description)
    return describe_match(db, match)


@router.get("")
def list_all(
    current_user: CurrentUser,
    db: DatabaseSession,
    job_id: UUID | None = None,
    status: MatchStatus | None = None,
    limit: Annotated[int | None, Query(ge=1, le=100)] = None,
) -> list[MatchSummary]:
    return summaries(db, current_user.id, job_id=job_id, status=status, limit=limit)


@router.get("/{match_id}")
def read(match: OwnedMatch, db: DatabaseSession) -> MatchDetail:
    return describe_match(db, match)


@router.post("/{match_id}/retries", status_code=status.HTTP_201_CREATED)
def retry(match: OwnedMatch, db: DatabaseSession, queue: JobQueueDependency) -> MatchDetail:
    retry_match(db, queue, match)
    return describe_match(db, match)


@router.put("/{match_id}/items/{item_id}/answer")
def answer(
    data: AnswerRequest, match: OwnedMatch, item: OwnedMatchItem, db: DatabaseSession
) -> MatchDetail:
    answer_gap(db, item, data.answer)
    return describe_match(db, match)


@job_list_router.get("")
def list_jobs(current_user: CurrentUser, db: DatabaseSession) -> list[JobSummary]:
    return job_summaries(db, current_user.id)
