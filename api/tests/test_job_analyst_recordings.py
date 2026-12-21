import json

import pytest

from app.agents.job_analyst.agent import analyze_job
from app.agents.job_analyst.checks import check_job_analysis
from app.core.config import API_DIR, get_settings
from app.integrations.llm.recordings import RecordedLlmClient

CASES_DIR = API_DIR.parent / "evals" / "matching"


def case_file(case: str, name: str) -> str:
    return (CASES_DIR / case / name).read_text(encoding="utf-8").strip()


@pytest.mark.parametrize("case", ["tech-junior", "tech-senior"])
def test_recorded_answers_match_the_expected_requirements(case: str) -> None:
    """It fails when the prompt, the contract, the model or the posting changes without
    recording again."""
    settings = get_settings()
    job_text = case_file(case, "job.txt")
    expected = json.loads(case_file(case, "expected.json"))

    analysis = analyze_job(
        RecordedLlmClient(settings.llm_recordings_dir), settings.llm_model, job_text, []
    )

    assert check_job_analysis(job_text, analysis) == []
    assert (analysis.title, analysis.company) == (expected["title"], expected["company"])

    # Categories are left to the evaluation: the model reads "experience with React" either way.
    assert sorted((r.type, r.min_experience_months or 0) for r in analysis.requirements) == sorted(
        (r["type"], r["min_experience_months"] or 0) for r in expected["requirements"]
    )
