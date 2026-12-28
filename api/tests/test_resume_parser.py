import pytest

from app.agents.resume_parser.agent import parse_resume
from app.agents.resume_parser.contract import ParsedResume, extraction_schema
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
        ("projects.pdf", "Rafaela Monteiro", [("2020-05", "2024-08")], {"Node.js", "Excel"}),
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


def test_projects_keep_their_own_technologies_and_link() -> None:
    agenda, rain_dashboard = parse_sample("projects.pdf").projects

    assert agenda.name == "Agenda da Feira"
    assert agenda.link == "https://github.com/example-rafaela/agenda-da-feira"
    assert set(agenda.technologies) == {"Node.js", "PostgreSQL", "React", "Docker", "Jest"}
    assert (rain_dashboard.technologies, rain_dashboard.link) == (["Python"], None)


def test_tecnologo_is_a_degree_and_a_technical_course_is_not() -> None:
    assert parse_sample("two_columns.pdf").education[0].level == "undergraduate"
    assert parse_sample("projects.pdf").education[0].level == "technical"


def test_model_is_not_asked_for_the_evidence_of_a_skill() -> None:
    skill = extraction_schema()["$defs"]["Skill"]

    assert set(skill["properties"]) == {"name", "category"}
