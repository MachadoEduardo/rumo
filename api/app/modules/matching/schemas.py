import uuid
from datetime import datetime
from enum import StrEnum
from typing import Self

from pydantic import BaseModel, model_validator

from app.modules.executions.schemas import ExecutionPublic
from app.modules.jobs.models import RequirementType, RequirementUncertainty
from app.modules.matching.models import Classification, GapAnswer, ItemUncertainty
from app.modules.matching.scoring import ScoreBand


class MatchStatus(StrEnum):
    ANALYZING = "analyzing"
    FAILED = "failed"
    DONE = "done"


class MatchRequest(BaseModel):
    """A pasted posting, or a job already saved."""

    resume_id: uuid.UUID
    job_description: str | None = None
    job_id: uuid.UUID | None = None

    @model_validator(mode="after")
    def check_one_job_source(self) -> Self:
        if (self.job_description is None) == (self.job_id is None):
            raise ValueError("Send either job_description or job_id")
        return self


class AnswerRequest(BaseModel):
    answer: GapAnswer | None


class MatchJob(BaseModel):
    title: str | None
    company: str | None


class MatchSummary(BaseModel):
    id: uuid.UUID
    job_id: uuid.UUID
    job: MatchJob
    resume_title: str
    created_at: datetime
    status: MatchStatus
    score: int | None
    band: ScoreBand | None


class ScorePartPublic(BaseModel):
    weight: float
    earned: float
    total: float


class ScorePartsPublic(BaseModel):
    required: ScorePartPublic
    preferred: ScorePartPublic


class EvidencePublic(BaseModel):
    source: str
    quote: str


class MatchItemPublic(BaseModel):
    id: uuid.UUID
    requirement_id: uuid.UUID
    text: str
    source_quote: str
    type: RequirementType
    min_experience_months: int | None
    requirement_uncertain_reason: RequirementUncertainty | None
    is_removed: bool
    classification: Classification
    # None with a minimum time, where the sum explains the classification.
    reason: str | None
    evidence: list[EvidencePublic]
    experience_months: int | None
    uncertain_reason: ItemUncertainty | None
    gap_answer: GapAnswer | None
    # What the requirement is still worth in the score.
    points: float


class MatchDetail(MatchSummary):
    job_description: str
    resume_id: uuid.UUID
    execution: ExecutionPublic | None
    previous_score: int | None
    score_parts: ScorePartsPublic
    has_resume_changed: bool
    # The latest finished analysis of the same resume and job, when it is not this one.
    newer_match_id: uuid.UUID | None
    # Known as soon as the job is read, while there are still no items.
    requirement_count: int
    items: list[MatchItemPublic]


class MatchOutcome(BaseModel):
    status: MatchStatus
    score: int | None
    band: ScoreBand | None


class JobSummary(BaseModel):
    id: uuid.UUID
    title: str | None
    company: str | None
    created_at: datetime
    match_count: int
    latest_match: MatchOutcome | None
