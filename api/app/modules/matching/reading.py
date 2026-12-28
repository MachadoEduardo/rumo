"""Builds what the API answers about analyses. Score, points and state are calculated here, on
every read."""

from collections import defaultdict
from decimal import Decimal
from uuid import UUID

from sqlalchemy import ColumnElement
from sqlalchemy.orm import load_only
from sqlmodel import Session, col, func, select

from app.agents.resume_parser.contract import ParsedResume
from app.modules.executions.models import (
    ACTIVE_EXECUTION_STATUSES,
    AgentExecution,
    ExecutionStatus,
)
from app.modules.executions.service import describe_execution
from app.modules.jobs.models import JobOpportunity, JobRequirement, RequirementType
from app.modules.matching.evidence_source import evidence_source
from app.modules.matching.models import JobMatch, JobMatchItem
from app.modules.matching.schemas import (
    EvidencePublic,
    JobSummary,
    MatchDetail,
    MatchItemPublic,
    MatchJob,
    MatchOutcome,
    MatchStatus,
    MatchSummary,
    ScorePartPublic,
    ScorePartsPublic,
)
from app.modules.matching.scoring import (
    ScoredRequirement,
    ScorePart,
    points_left,
    score_band,
    score_parts,
    total_score,
)
from app.modules.resumes.models import Resume

Items = list[tuple[JobMatchItem, JobRequirement]]


def status_of(execution_status: str | None) -> MatchStatus:
    if execution_status in ACTIVE_EXECUTION_STATUSES:
        return MatchStatus.ANALYZING
    if execution_status == ExecutionStatus.SUCCEEDED:
        return MatchStatus.DONE
    return MatchStatus.FAILED


def status_filter(status: MatchStatus) -> ColumnElement[bool]:
    column = col(AgentExecution.status)
    if status == MatchStatus.ANALYZING:
        return column.in_(ACTIVE_EXECUTION_STATUSES)
    if status == MatchStatus.DONE:
        return column == ExecutionStatus.SUCCEEDED
    return (column == ExecutionStatus.FAILED) | column.is_(None)


def items_of(db: Session, match_id: UUID) -> Items:
    query = (
        select(JobMatchItem, JobRequirement)
        .join(JobRequirement)
        .where(JobMatchItem.match_id == match_id)
        .order_by(col(JobRequirement.position))
    )
    return list(db.exec(query).all())


def scored(item: JobMatchItem, requirement: JobRequirement) -> ScoredRequirement:
    return ScoredRequirement(
        requirement.type, item.classification, requirement.removed_at is not None
    )


def score_parts_of(items: Items) -> dict[RequirementType, ScorePart]:
    requirements = []
    for item, requirement in items:
        requirements.append(scored(item, requirement))
    return score_parts(requirements)


def describe_part(part: ScorePart) -> ScorePartPublic:
    return ScorePartPublic(weight=part.weight, earned=part.earned, total=part.total)


def score_of(items: Items) -> int | None:
    return total_score(score_parts_of(items))


def scores_by_match(db: Session, match_ids: list[UUID]) -> dict[UUID, int | None]:
    """One query for all the matches, with only the columns that count for the score."""
    query = (
        select(
            JobMatchItem.match_id,
            JobRequirement.type,
            JobMatchItem.classification,
            JobRequirement.removed_at,
        )
        .join(JobRequirement)
        .where(col(JobMatchItem.match_id).in_(match_ids))
    )
    requirements: dict[UUID, list[ScoredRequirement]] = defaultdict(list)
    for match_id, requirement_type, classification, removed_at in db.exec(query):
        requirements[match_id].append(
            ScoredRequirement(requirement_type, classification, removed_at is not None)
        )
    scores = {}
    for match_id in match_ids:
        scores[match_id] = total_score(score_parts(requirements[match_id]))
    return scores


def summaries(
    db: Session,
    user_id: UUID,
    *,
    job_id: UUID | None = None,
    status: MatchStatus | None = None,
    limit: int | None = None,
) -> list[MatchSummary]:
    """Newest first."""
    query = (
        select(JobMatch, JobOpportunity, Resume.title, AgentExecution.status)
        .join(JobOpportunity, col(JobMatch.job_id) == col(JobOpportunity.id))
        .join(Resume, col(JobMatch.resume_id) == col(Resume.id))
        .outerjoin(AgentExecution, col(JobMatch.execution_id) == col(AgentExecution.id))
        .where(JobOpportunity.user_id == user_id)
        .order_by(col(JobMatch.created_at).desc())
        .limit(limit)
        # The resume copy and the job description are long, and no list shows them.
        .options(
            load_only(JobMatch.created_at, raiseload=True),  # ty: ignore[invalid-argument-type]
            load_only(
                JobOpportunity.title,  # ty: ignore[invalid-argument-type]
                JobOpportunity.company,  # ty: ignore[invalid-argument-type]
                raiseload=True,
            ),
        )
    )
    if job_id is not None:
        query = query.where(JobMatch.job_id == job_id)
    if status is not None:
        query = query.where(status_filter(status))
    rows = db.exec(query).all()
    done = [match.id for match, _, _, state in rows if state == ExecutionStatus.SUCCEEDED]
    scores = scores_by_match(db, done)
    found = []
    for match, job, resume_title, state in rows:
        score = scores.get(match.id)
        found.append(
            MatchSummary(
                id=match.id,
                job_id=job.id,
                job=MatchJob(title=job.title, company=job.company),
                resume_title=resume_title,
                created_at=match.created_at,
                status=status_of(state),
                score=score,
                band=score_band(score),
            )
        )
    return found


def finished_matches_of_the_pair(db: Session, match: JobMatch) -> list[JobMatch]:
    """Other finished analyses of the same resume and job, newest first."""
    query = (
        select(JobMatch)
        .join(AgentExecution)
        .where(
            JobMatch.job_id == match.job_id,
            JobMatch.resume_id == match.resume_id,
            JobMatch.id != match.id,
            AgentExecution.status == ExecutionStatus.SUCCEEDED,
        )
        .order_by(col(JobMatch.created_at).desc())
    )
    return list(db.exec(query))


def describe_item(
    item: JobMatchItem, requirement: JobRequirement, resume: ParsedResume, points: Decimal
) -> MatchItemPublic:
    return MatchItemPublic(
        id=item.id,
        requirement_id=requirement.id,
        text=requirement.text,
        source_quote=requirement.source_quote,
        type=requirement.type,
        min_experience_months=requirement.min_experience_months,
        requirement_uncertain_reason=requirement.uncertain_reason,
        is_removed=requirement.removed_at is not None,
        classification=item.classification,
        reason=item.reason,
        evidence=[
            EvidencePublic(source=evidence_source(resume, e["path"]), quote=e["quote"])
            for e in item.evidence
        ],
        experience_months=item.experience_months,
        uncertain_reason=item.uncertain_reason,
        gap_answer=item.gap_answer,
        points=points,
    )


def requirement_count_of(db: Session, job_id: UUID) -> int:
    query = select(func.count()).select_from(JobRequirement).where(JobRequirement.job_id == job_id)
    return db.exec(query).one()


def describe_match(db: Session, match: JobMatch) -> MatchDetail:
    job = db.get_one(JobOpportunity, match.job_id)
    resume = db.get_one(Resume, match.resume_id)
    execution = (
        db.get(AgentExecution, match.execution_id) if match.execution_id is not None else None
    )
    status = status_of(execution.status if execution else None)
    items = items_of(db, match.id)
    parts = score_parts_of(items)
    score = total_score(parts)
    others = finished_matches_of_the_pair(db, match) if status == MatchStatus.DONE else []
    previous = next((other for other in others if other.created_at < match.created_at), None)
    newer = next((other for other in others if other.created_at > match.created_at), None)
    previous_score = None
    if previous is not None:
        previous_score = score_of(items_of(db, previous.id))
    snapshot = ParsedResume.model_validate(match.resume_content)

    return MatchDetail(
        id=match.id,
        job_id=job.id,
        job=MatchJob(title=job.title, company=job.company),
        job_description=job.description,
        resume_id=resume.id,
        resume_title=resume.title,
        created_at=match.created_at,
        status=status,
        execution=describe_execution(db, execution) if execution else None,
        score=score,
        band=score_band(score),
        previous_score=previous_score,
        score_parts=ScorePartsPublic(
            required=describe_part(parts[RequirementType.REQUIRED]),
            preferred=describe_part(parts[RequirementType.PREFERRED]),
        ),
        has_resume_changed=resume.confirmed_at != match.resume_confirmed_at,
        newer_match_id=newer.id if newer else None,
        requirement_count=requirement_count_of(db, job.id),
        items=[
            describe_item(
                item, requirement, snapshot, points_left(scored(item, requirement), parts)
            )
            for item, requirement in items
        ],
    )


def outcome_of(matches: list[MatchSummary]) -> MatchOutcome | None:
    """The running analysis, or else the latest finished one, or else the latest one."""
    for status in (MatchStatus.ANALYZING, MatchStatus.DONE, MatchStatus.FAILED):
        found = next((match for match in matches if match.status == status), None)
        if found:
            return MatchOutcome(status=found.status, score=found.score, band=found.band)
    return None


def job_summaries(db: Session, user_id: UUID) -> list[JobSummary]:
    matches: dict[UUID, list[MatchSummary]] = defaultdict(list)
    for match in summaries(db, user_id):
        matches[match.job_id].append(match)
    query = (
        select(
            JobOpportunity.id,
            JobOpportunity.title,
            JobOpportunity.company,
            JobOpportunity.created_at,
        )
        .where(JobOpportunity.user_id == user_id)
        .order_by(col(JobOpportunity.created_at).desc())
    )
    return [
        JobSummary(
            id=job_id,
            title=title,
            company=company,
            created_at=created_at,
            match_count=len(matches[job_id]),
            latest_match=outcome_of(matches[job_id]),
        )
        for job_id, title, company, created_at in db.exec(query)
    ]
