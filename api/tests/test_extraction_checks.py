from datetime import date
from typing import Any

import pytest
from pydantic import ValidationError

from app.agents.resume_parser.contract import Experience, ParsedResume
from app.modules.resumes.extraction_checks import check_extraction

TODAY = date(2026, 12, 15)


def job(start: str | None, end: str | None) -> dict[str, Any]:
    return {
        "company": "Empresa Exemplo",
        "role": "Analista",
        "start_date": start,
        "end_date": end,
        "description": [],
    }


def course(start: str | None, end: str | None) -> dict[str, Any]:
    return {
        "institution": "Faculdade Fictícia",
        "course": "Sistemas de Informação",
        "level": "undergraduate",
        "start_date": start,
        "end_date": end,
    }


def project(link: str | None = None) -> dict[str, Any]:
    return {
        "name": "Agenda de estudos",
        "description": ["Publiquei o site com React."],
        "technologies": ["Docker", "Vue"],
        "link": link,
    }


def skill(name: str) -> dict[str, Any]:
    return {"name": name, "category": "technical"}


def parsed_resume(links: list[str] | None = None, **sections: Any) -> ParsedResume:
    content = {
        "personal_information": {
            "name": "Ana",
            "email": None,
            "phone": None,
            "location": None,
            "links": links or [],
        },
        "summary": None,
        "experiences": [],
        "projects": [],
        "education": [],
        "skills": [],
        "languages": [],
        "certifications": [],
        "extraction_warnings": [],
    }
    return ParsedResume.model_validate(content | sections)


def warned_fields(parsed: ParsedResume) -> list[str]:
    return [warning.field for warning in check_extraction(parsed, TODAY).extraction_warnings]


@pytest.mark.parametrize(
    ("start", "end", "fields"),
    [
        ("2022-03", None, []),
        ("2022-03", "2022-03", []),
        ("2022", "2022-03", []),
        ("2022-03", "2022", []),
        ("2026-12", None, []),
        ("2022-03", "2021-12", ["end_date"]),
        ("2022-03", "2021", ["end_date"]),
        (None, "2022-03", ["start_date"]),
        ("2027-01", None, ["start_date"]),
        ("2022-03", "2027", ["end_date"]),
    ],
)
def test_job_dates_that_look_wrong_become_warnings(
    start: str | None, end: str | None, fields: list[str]
) -> None:
    parsed = parsed_resume(experiences=[job("2020-01", "2021-01"), job(start, end)])

    assert warned_fields(parsed) == [f"experiences.1.{field}" for field in fields]


def test_expected_graduation_date_is_not_a_warning() -> None:
    assert warned_fields(parsed_resume(education=[course("2024", "2028")])) == []
    assert warned_fields(parsed_resume(education=[course("2024", "2020")])) == [
        "education.0.end_date"
    ]


def test_repeated_skill_is_a_warning_whatever_the_case() -> None:
    parsed = parsed_resume(skills=[skill("Python"), skill("SQL"), skill("python ")])

    assert warned_fields(parsed) == ["skills.2"]


@pytest.mark.parametrize(
    ("name", "evidence"),
    [
        ("react", "experience"),
        ("C++", "experience"),
        ("Java", "explicitly_listed"),
        ("C", "explicitly_listed"),
        ("vue", "project"),
        ("Docker", "project"),
        ("Sistemas de Informação", "education"),
        ("Kubernetes", "explicitly_listed"),
    ],
)
def test_skill_evidence_is_where_its_name_appears(name: str, evidence: str) -> None:
    experience = job("2022", None) | {"description": ["Criei telas em React, JavaScript e C++."]}
    parsed = parsed_resume(
        experiences=[experience],
        projects=[project()],
        education=[course("2018", "2021")],
        skills=[skill(name)],
    )

    assert check_extraction(parsed, TODAY).skills[0].evidence == evidence


def test_only_web_links_are_kept() -> None:
    links = ["https://example.com/ana", "HTTP://example.com", "javascript:alert(1)", "ana.dev"]

    checked = check_extraction(parsed_resume(links=links), TODAY)

    assert checked.personal_information.links == links[:2]


@pytest.mark.parametrize(
    ("link", "kept"),
    [
        ("https://example.com/agenda", "https://example.com/agenda"),
        ("javascript:alert(1)", None),
        (None, None),
    ],
)
def test_project_link_follows_the_same_rule(link: str | None, kept: str | None) -> None:
    checked = check_extraction(parsed_resume(projects=[project(link)]), TODAY)

    assert checked.projects[0].link == kept


def test_parser_warnings_are_kept_unless_the_code_explains_the_same_field() -> None:
    parsed = parsed_resume(
        experiences=[job("2022-03", "2021-12")],
        extraction_warnings=[
            {"field": "experiences.0.end_date", "message": "Confira a data."},
            {"field": "experiences.0.role", "message": "Há dois cargos no texto."},
        ],
    )

    messages = [w.message for w in check_extraction(parsed, TODAY).extraction_warnings]

    assert messages == ["Há dois cargos no texto.", "A data de fim é anterior à de início."]


@pytest.mark.parametrize("invalid", ["03/2022", "2022-13", "2022-3", "atual", ""])
def test_contract_rejects_other_date_formats(invalid: str) -> None:
    with pytest.raises(ValidationError):
        Experience.model_validate(job(invalid, None))
