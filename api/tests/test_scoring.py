from decimal import Decimal

import pytest

from app.modules.jobs.models import RequirementType
from app.modules.matching.models import Classification
from app.modules.matching.scoring import (
    ScoreBand,
    ScoredRequirement,
    ScorePart,
    points_left,
    score_band,
    score_parts,
    total_score,
)

WEIGHTS = {RequirementType.REQUIRED: Decimal(1), RequirementType.PREFERRED: Decimal("0.5")}


def required(classification: str, **changes: bool) -> ScoredRequirement:
    return ScoredRequirement(RequirementType.REQUIRED, Classification(classification), **changes)


def preferred(classification: str) -> ScoredRequirement:
    return ScoredRequirement(RequirementType.PREFERRED, Classification(classification))


def test_each_type_is_summed_with_its_weight() -> None:
    requirements = [required("meets"), required("partial"), preferred("meets")]

    parts = score_parts(requirements, WEIGHTS)

    assert parts[RequirementType.REQUIRED] == ScorePart(Decimal(1), Decimal("1.5"), Decimal(2))
    assert parts[RequirementType.PREFERRED] == ScorePart(
        Decimal("0.5"), Decimal("0.5"), Decimal("0.5")
    )
    assert total_score(parts) == 80


def test_half_a_point_is_rounded_up() -> None:
    # 149 of 200 is exactly 74.5, which the built-in round() would turn into 74.
    requirements = [required("meets")] * 74 + [required("partial")] + [required("missing")] * 25

    assert total_score(score_parts(requirements, WEIGHTS)) == 75


def test_removed_and_not_assessable_requirements_stay_out() -> None:
    requirements = [
        required("meets"),
        required("missing", is_removed=True),
        required("not_assessable"),
    ]

    assert total_score(score_parts(requirements, WEIGHTS)) == 100


@pytest.mark.parametrize(
    "requirements",
    [[], [required("not_assessable")], [required("meets", is_removed=True)]],
)
def test_there_is_no_score_without_an_assessable_requirement(
    requirements: list[ScoredRequirement],
) -> None:
    assert total_score(score_parts(requirements, WEIGHTS)) is None


@pytest.mark.parametrize(
    ("score", "band"),
    [(49, ScoreBand.LOW), (50, ScoreBand.AVERAGE), (74, ScoreBand.AVERAGE), (75, ScoreBand.GOOD)],
)
def test_band_limits(score: int, band: ScoreBand) -> None:
    assert score_band(score) == band


def test_points_left_add_up_to_what_is_missing() -> None:
    requirements = [required("meets"), required("partial"), preferred("missing")]
    parts = score_parts(requirements, WEIGHTS)

    assert [points_left(r, parts) for r in requirements] == [0, 20, 20]
    assert total_score(parts) == 60


def test_requirement_outside_the_score_is_worth_no_points() -> None:
    parts = score_parts([required("not_assessable")], WEIGHTS)

    assert points_left(required("not_assessable"), parts) == 0
