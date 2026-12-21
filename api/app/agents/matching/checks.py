"""What the code can prove about the Matching Agent's answer."""

from pydantic import BaseModel

from app.agents.matching.contract import (
    Evidence,
    MatchAssessment,
    RequirementAssessment,
    RequirementToAssess,
)
from app.agents.orchestrator import Problem
from app.agents.quotes import contains_quote
from app.agents.resume_parser.contract import ParsedResume

WRONG_REQUIREMENTS = "wrong_requirements"
RESUME_EVIDENCE_NOT_FOUND = "resume_evidence_not_found"
INCONSISTENT_CLASSIFICATION = "inconsistent_classification"
CATEGORIES_THAT_MAY_NOT_BE_ASSESSABLE = ("behavioral", "availability")
LIST_SECTIONS = ("experiences", "projects", "education", "skills", "languages", "certifications")


def resume_item(resume: ParsedResume, path: str) -> BaseModel | str | None:
    """The part of the resume a path such as "experiences.0" points at, if it exists."""
    if path == "summary":
        return resume.summary
    section, _, index = path.partition(".")
    if section not in LIST_SECTIONS or not index.isdecimal():
        return None
    items: list[BaseModel] = getattr(resume, section)
    return items[int(index)] if int(index) < len(items) else None


def item_text(item: BaseModel | str) -> str:
    if isinstance(item, str):
        return item
    # A skill's category and evidence are labels of the app, not text a resume says.
    values = item.model_dump(exclude={"category", "evidence"}).values()
    parts = [part for value in values for part in (value if isinstance(value, list) else [value])]
    return " ".join(str(part) for part in parts if part is not None)


def is_quoted_from_resume(resume: ParsedResume, evidence: Evidence) -> bool:
    item = resume_item(resume, evidence.path)
    return item is not None and contains_quote(item_text(item), evidence.quote)


def check_item(
    requirement: RequirementToAssess, item: RequirementAssessment, resume: ParsedResume
) -> list[Problem]:
    problems: list[Problem] = []

    def report(code: str, message: str) -> None:
        problems.append(Problem(item.position, code, f"Requisito {item.position}: {message}"))

    for evidence in item.evidence:
        if not is_quoted_from_resume(resume, evidence):
            message = f'o trecho "{evidence.quote}" não está em "{evidence.path}".'
            report(RESUME_EVIDENCE_NOT_FOUND, message)

    # With a minimum time the code classifies, so only the counted experiences matter.
    if requirement.min_experience_months is not None:
        for index in item.counted_experiences:
            if not 0 <= index < len(resume.experiences):
                report(RESUME_EVIDENCE_NOT_FOUND, f"a experiência {index} não existe.")
        return problems

    needs_evidence = item.classification in ("meets", "partial")
    if needs_evidence and not item.evidence:
        report(RESUME_EVIDENCE_NOT_FOUND, f'"{item.classification}" exige uma evidência.')
    if not needs_evidence and item.evidence:
        report(INCONSISTENT_CLASSIFICATION, f'"{item.classification}" não leva evidência.')
    if (
        item.classification == "not_assessable"
        and requirement.category not in CATEGORIES_THAT_MAY_NOT_BE_ASSESSABLE
    ):
        message = '"not_assessable" só vale para comportamento e disponibilidade.'
        report(INCONSISTENT_CLASSIFICATION, message)
    return problems


def check_assessment(
    requirements: list[RequirementToAssess], resume: ParsedResume, assessment: MatchAssessment
) -> list[Problem]:
    by_position = {requirement.position: requirement for requirement in requirements}
    answered = sorted(item.position for item in assessment.items)
    problems: list[Problem] = []
    if answered != sorted(by_position):
        message = (
            f"Devolva exatamente um item para cada posição de {sorted(by_position)}; "
            f"vieram {answered}."
        )
        problems.append(Problem(-1, WRONG_REQUIREMENTS, message))
    for item in assessment.items:
        if item.position in by_position:
            problems.extend(check_item(by_position[item.position], item, resume))
    return problems
