from datetime import date

import pytest

from app.agents.resume_parser.contract import Experience
from app.modules.matching.experience_time import total_months

TODAY = date(2026, 12, 21)


def job(start: str | None, end: str | None) -> Experience:
    return Experience(
        company="Empresa", role="Analista", start_date=start, end_date=end, description=[]
    )


@pytest.mark.parametrize(
    ("periods", "months"),
    [
        ([("2024-01", "2024-12")], 12),
        ([("2024-01", "2024-06"), ("2024-04", "2024-09")], 9),
        ([("2024-01", "2024-02"), ("2025-01", "2025-02")], 4),
        ([("2026-10", None)], 3),
        ([("2023", "2024")], 13),
        ([(None, "2024-12")], 0),
        ([("2024-05", "2024-01")], 0),
    ],
    ids=[
        "end month included",
        "overlap counted once",
        "gap not counted",
        "current job",
        "year without a month counts as July",
        "no start",
        "end before start",
    ],
)
def test_months_of_the_counted_experiences(
    periods: list[tuple[str | None, str | None]], months: int
) -> None:
    experiences = [job(start, end) for start, end in periods]

    assert total_months(experiences, list(range(len(experiences))), TODAY) == months


def test_only_the_counted_experiences_that_exist_are_summed() -> None:
    experiences = [job("2024-01", "2024-12"), job("2020-01", "2020-12")]

    assert total_months(experiences, [0, 7, -1], TODAY) == 12
