import json
from datetime import UTC, datetime

import pytest
from sqlmodel import Session

from app.core.config import API_DIR, get_settings
from app.integrations.llm.recordings import RecordedLlmClient
from app.modules.executions.models import ExecutionStatus
from tests.match_helpers import new_match, run_match, saved_items

CASES_DIR = API_DIR.parent / "evals" / "matching"


@pytest.mark.parametrize(("case", "months"), [("tech-junior", []), ("tech-senior", [90, 21])])
def test_whole_analysis_from_the_recorded_answers(
    db: Session, case: str, months: list[int]
) -> None:
    """It fails when a prompt, a contract, the model or one of the case files changes without
    recording again. How well the model classifies is measured by the evaluation, not here."""
    folder = CASES_DIR / case
    job_text = (folder / "job.txt").read_text(encoding="utf-8").strip()
    resume = json.loads((folder / "resume.json").read_text(encoding="utf-8"))
    expected = json.loads((folder / "expected.json").read_text(encoding="utf-8"))
    match = new_match(db, resume, job_text)
    match.created_at = datetime.fromisoformat(expected["reference_date"]).replace(tzinfo=UTC)
    db.commit()

    execution = run_match(db, match, RecordedLlmClient(get_settings().llm_recordings_dir))

    assert execution.status == ExecutionStatus.SUCCEEDED
    items = [item for _, item in saved_items(db, match)]
    assert len(items) == len(expected["requirements"])
    assert [item.experience_months for item in items if item.experience_months] == months
    assert all(item.uncertain_reason is None for item in items)
