from typing import Literal

from pydantic import BaseModel


class Evidence(BaseModel):
    path: str
    quote: str


class RequirementAssessment(BaseModel):
    position: int
    classification: Literal["meets", "partial", "missing", "not_assessable"]
    evidence: list[Evidence]
    counted_experiences: list[int]
    reason: str


class MatchAssessment(BaseModel):
    items: list[RequirementAssessment]
