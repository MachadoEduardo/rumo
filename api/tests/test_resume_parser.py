import pytest

from app.agents.resume_parser.agent import parse_resume
from app.agents.resume_parser.contract import ParsedResume
from app.core.config import get_settings
from app.integrations.llm.recordings import RecordedLlmClient
from app.modules.resumes.documents import check_file, extract_text
from tests.test_resume_documents import sample


def parse_sample(name: str) -> ParsedResume:
    """Answers from the versioned recordings. It fails when the prompt, the contract, the model
    or the text extraction changes without recording again."""
    settings = get_settings()
    content = sample(name)
    text = extract_text(content, check_file(content))
    return parse_resume(RecordedLlmClient(settings.llm_recordings_dir), settings.llm_model, text)


@pytest.mark.parametrize(
    ("name", "person", "jobs", "some_skills"),
    [
        (
            "one_column.pdf",
            "Marina Duarte",
            [("2022-03", None), ("2019-07", "2022-02")],
            {"Python", "Kubernetes"},
        ),
        (
            "two_columns.pdf",
            "Caio Nogueira",
            [("2021-01", None), ("2018-02", "2020-12")],
            {"Power BI", "Comunicação"},
        ),
        ("word.docx", "Lívia Sampaio", [("2025-02", "2025-11")], {"React", "Figma"}),
    ],
)
def test_recorded_answers_match_the_sample_resumes(
    name: str, person: str, jobs: list[tuple[str, str | None]], some_skills: set[str]
) -> None:
    parsed = parse_sample(name)

    assert parsed.personal_information.name == person
    assert [(job.start_date, job.end_date) for job in parsed.experiences] == jobs
    assert some_skills <= {skill.name for skill in parsed.skills}


def test_year_without_a_month_is_kept_as_written() -> None:
    education = parse_sample("one_column.pdf").education[0]

    assert (education.start_date, education.end_date) == ("2015", "2019")
