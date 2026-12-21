"""How long the counted experiences add up to, in months. The model says which experiences
count; the sum is done here."""

from datetime import date

from app.agents.resume_parser.contract import Experience

MONTH_WHEN_ONLY_THE_YEAR_IS_KNOWN = 7


def month_number(year: int, month: int) -> int:
    return year * 12 + month - 1


def parse_month(resume_date: str) -> int:
    """Accepts the two formats of the resume contract, YYYY-MM and YYYY."""
    year, _, month = resume_date.partition("-")
    return month_number(int(year), int(month) if month else MONTH_WHEN_ONLY_THE_YEAR_IS_KNOWN)


def total_months(experiences: list[Experience], counted: list[int], reference_date: date) -> int:
    """Overlapping months count once and the end month is included. A job without an end goes
    up to the reference date. Without a start date, or with an unknown index, nothing counts."""
    current_month = month_number(reference_date.year, reference_date.month)
    months: set[int] = set()
    for index in counted:
        if not 0 <= index < len(experiences):
            continue
        start, end = experiences[index].start_date, experiences[index].end_date
        if start is None:
            continue
        last = parse_month(end) if end else current_month
        months.update(range(parse_month(start), last + 1))
    return len(months)
