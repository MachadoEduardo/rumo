from datetime import date

import pytest

from app.agents.matching.checks import is_quoted_from_resume
from app.agents.matching.contract import Evidence, RequirementAssessment
from app.agents.resume_parser.contract import ParsedResume
from app.modules.jobs.models import RequirementCategory
from app.modules.matching.models import Classification
from app.modules.matching.result_rules import LISTED_SKILL_ONLY_REASON, ItemResult, apply_rules

TODAY = date(2026, 12, 21)

RESUME = ParsedResume.model_validate(
    {
        "personal_information": {
            "name": "Ana",
            "email": None,
            "phone": None,
            "location": None,
            "links": [],
        },
        "summary": "Desenvolvedora de APIs.",
        "experiences": [
            {
                "company": "Empresa",
                "role": "Desenvolvedora",
                "start_date": "2025-01",
                "end_date": "2025-12",
                "description": ["Criei APIs em   Python."],
            }
        ],
        "projects": [],
        "education": [],
        "skills": [
            {"name": "Docker", "category": "technical", "evidence": "explicitly_listed"},
            {"name": "Python", "category": "technical", "evidence": "experience"},
        ],
        "languages": [],
        "certifications": [],
        "extraction_warnings": [],
    }
)

PYTHON_IN_EXPERIENCE = Evidence(path="experiences.0", quote="apis em python")


def assessment(
    classification: str = "meets", evidence: list[Evidence] | None = None, **changes: object
) -> RequirementAssessment:
    fields = {"position": 0, "counted_experiences": [], "reason": "Motivo do modelo."}
    return RequirementAssessment(
        classification=classification, evidence=evidence or [], **(fields | changes)
    )


def rules(
    answer: RequirementAssessment,
    category: str = "technical",
    min_months: int | None = None,
    text: str = "Requisito",
) -> ItemResult:
    return apply_rules(answer, text, RequirementCategory(category), min_months, RESUME, TODAY)


@pytest.mark.parametrize(
    ("path", "quote", "found"),
    [
        ("experiences.0", "APIs em Python", True),
        ("summary", "desenvolvedora de apis", True),
        ("skills.0", "Docker", True),
        ("skills.0", "explicitly_listed", False),
        ("experiences.0", "Java", False),
        ("experiences.1", "APIs em Python", False),
        ("personal_information", "Ana", False),
        ("experiences.x", "APIs", False),
        ("experiences.0", "  ", False),
    ],
)
def test_quote_has_to_be_in_the_item_it_points_at(path: str, quote: str, found: bool) -> None:
    assert is_quoted_from_resume(RESUME, Evidence(path=path, quote=quote)) is found


def test_evidence_that_is_not_in_the_resume_is_dropped() -> None:
    invented = Evidence(path="experiences.0", quote="Kubernetes")

    result = rules(assessment(evidence=[invented, PYTHON_IN_EXPERIENCE]))

    assert result.evidence == [PYTHON_IN_EXPERIENCE]


@pytest.mark.parametrize("category", ["technical", "experience"])
def test_skill_only_listed_is_partial_and_says_why(category: str) -> None:
    result = rules(assessment(evidence=[Evidence(path="skills.0", quote="Docker")]), category)

    assert result.classification == Classification.PARTIAL
    assert result.reason == LISTED_SKILL_ONLY_REASON


@pytest.mark.parametrize(
    ("evidence", "category"),
    [
        ([Evidence(path="skills.1", quote="Python")], "technical"),
        ([Evidence(path="skills.0", quote="Docker"), PYTHON_IN_EXPERIENCE], "technical"),
        ([Evidence(path="skills.0", quote="Docker")], "language"),
    ],
    ids=["skill shown in an experience", "other evidence too", "not about using a tool"],
)
def test_the_models_classification_and_reason_stay(evidence: list[Evidence], category: str) -> None:
    result = rules(assessment(evidence=evidence), category)

    assert result.classification == Classification.MEETS
    assert result.reason == "Motivo do modelo."


@pytest.mark.parametrize("category", ["technical", "experience"])
def test_missing_requirement_named_in_the_skill_list_is_partial(category: str) -> None:
    result = rules(assessment("missing"), category, text="Imagens com docker")

    assert result == ItemResult(
        Classification.PARTIAL,
        LISTED_SKILL_ONLY_REASON,
        [Evidence(path="skills.0", quote="Docker")],
    )


@pytest.mark.parametrize(
    ("text", "category"),
    [
        ("Docker Swarm em produção", "language"),
        ("Dockerfile", "technical"),
        ("Python para dados", "technical"),
    ],
    ids=["not about using a tool", "only part of a word", "skill shown in an experience"],
)
def test_missing_stays_missing(text: str, category: str) -> None:
    result = rules(assessment("missing"), category, text=text)

    assert result == ItemResult(Classification.MISSING, "Motivo do modelo.", [])


@pytest.mark.parametrize(
    ("min_months", "classification"),
    [(12, "meets"), (13, "partial"), (24, "partial"), (25, "missing")],
)
def test_minimum_time_is_classified_by_the_code(min_months: int, classification: str) -> None:
    answer = assessment("missing", [PYTHON_IN_EXPERIENCE], counted_experiences=[0])

    result = rules(answer, "experience", min_months)

    assert result == ItemResult(
        Classification(classification), None, [PYTHON_IN_EXPERIENCE], experience_months=12
    )
