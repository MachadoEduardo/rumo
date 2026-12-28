"""The score, its band and what each requirement is still worth. Never stored: it is
calculated on every read, from the classifications and the job's requirements."""

from collections.abc import Mapping
from dataclasses import dataclass
from decimal import ROUND_HALF_UP, Decimal
from enum import StrEnum

from app.modules.jobs.models import RequirementType
from app.modules.matching.models import Classification

CLASSIFICATION_VALUES = {
    Classification.MEETS: Decimal(1),
    Classification.PARTIAL: Decimal("0.5"),
    Classification.MISSING: Decimal(0),
}
WEIGHTS = {RequirementType.REQUIRED: Decimal(1), RequirementType.PREFERRED: Decimal("0.5")}
GOOD_SCORE = 75
AVERAGE_SCORE = 50


class ScoreBand(StrEnum):
    GOOD = "good"
    AVERAGE = "average"
    LOW = "low"


@dataclass(frozen=True)
class ScoredRequirement:
    type: RequirementType
    classification: Classification
    is_removed: bool = False

    @property
    def counts(self) -> bool:
        return not self.is_removed and self.classification in CLASSIFICATION_VALUES


@dataclass(frozen=True)
class ScorePart:
    weight: Decimal
    earned: Decimal
    total: Decimal


def score_parts(requirements: list[ScoredRequirement]) -> dict[RequirementType, ScorePart]:
    parts = {}
    for requirement_type, weight in WEIGHTS.items():
        earned = Decimal(0)
        total = Decimal(0)
        for requirement in requirements:
            if requirement.type == requirement_type and requirement.counts:
                earned += weight * CLASSIFICATION_VALUES[requirement.classification]
                total += weight
        parts[requirement_type] = ScorePart(weight, earned, total)
    return parts


def possible_total(parts: Mapping[RequirementType, ScorePart]) -> Decimal:
    total = Decimal(0)
    for part in parts.values():
        total += part.total
    return total


def total_score(parts: Mapping[RequirementType, ScorePart]) -> int | None:
    """None when no requirement can be assessed."""
    total = possible_total(parts)
    if total == 0:
        return None
    earned = Decimal(0)
    for part in parts.values():
        earned += part.earned
    return int((100 * earned / total).quantize(Decimal(1), rounding=ROUND_HALF_UP))


def score_band(score: int | None) -> ScoreBand | None:
    if score is None:
        return None
    if score >= GOOD_SCORE:
        return ScoreBand.GOOD
    if score >= AVERAGE_SCORE:
        return ScoreBand.AVERAGE
    return ScoreBand.LOW


def points_left(
    requirement: ScoredRequirement, parts: Mapping[RequirementType, ScorePart]
) -> Decimal:
    """How much the score would rise if the requirement were fully met."""
    if not requirement.counts:
        return Decimal(0)
    missing_value = 1 - CLASSIFICATION_VALUES[requirement.classification]
    return 100 * parts[requirement.type].weight * missing_value / possible_total(parts)
