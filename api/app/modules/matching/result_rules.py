"""What the code decides on top of the Matching Agent's classification."""

from dataclasses import dataclass
from datetime import date

from app.agents.matching.checks import is_quoted_from_resume, resume_item
from app.agents.matching.contract import Evidence, RequirementAssessment
from app.agents.quotes import mentions
from app.agents.resume_parser.contract import ParsedResume, Skill
from app.modules.jobs.models import RequirementCategory
from app.modules.matching.experience_time import total_months
from app.modules.matching.models import Classification

# The model files "experience with React" under either one. With a minimum time, the sum decides.
CATEGORIES_THAT_NEED_USE = (RequirementCategory.TECHNICAL, RequirementCategory.EXPERIENCE)
LISTED_SKILL_ONLY_REASON = (
    "Aparece só na lista de competências, sem experiência ou projeto que mostre o uso."
)


@dataclass(frozen=True)
class ItemResult:
    classification: Classification
    reason: str | None
    evidence: list[Evidence]
    experience_months: int | None = None


def classify_by_time(months: int, min_months: int) -> Classification:
    if months >= min_months:
        return Classification.MEETS
    if months * 2 >= min_months:
        return Classification.PARTIAL
    return Classification.MISSING


def is_only_listed_skill(resume: ParsedResume, evidence: Evidence) -> bool:
    item = resume_item(resume, evidence.path)
    return isinstance(item, Skill) and item.evidence == "explicitly_listed"


def listed_skill_named_in(resume: ParsedResume, requirement_text: str) -> Evidence | None:
    for index, skill in enumerate(resume.skills):
        if skill.evidence == "explicitly_listed" and mentions(requirement_text, skill.name):
            return Evidence(path=f"skills.{index}", quote=skill.name)
    return None


def apply_rules(
    assessment: RequirementAssessment,
    requirement_text: str,
    category: RequirementCategory,
    min_experience_months: int | None,
    resume: ParsedResume,
    reference_date: date,
) -> ItemResult:
    evidence = [e for e in assessment.evidence if is_quoted_from_resume(resume, e)]
    if min_experience_months is not None:
        months = total_months(resume.experiences, assessment.counted_experiences, reference_date)
        classification = classify_by_time(months, min_experience_months)
        return ItemResult(classification, None, evidence, months)

    classification = Classification(assessment.classification)
    is_listed_only = (
        category in CATEGORIES_THAT_NEED_USE
        and bool(evidence)
        and all(is_only_listed_skill(resume, e) for e in evidence)
    )
    if classification == Classification.MEETS and is_listed_only:
        return ItemResult(Classification.PARTIAL, LISTED_SKILL_ONLY_REASON, evidence)
    # The model sometimes says a skill is missing when the resume lists it.
    if classification == Classification.MISSING and category in CATEGORIES_THAT_NEED_USE:
        listed = listed_skill_named_in(resume, requirement_text)
        if listed:
            return ItemResult(Classification.PARTIAL, LISTED_SKILL_ONLY_REASON, [listed])
    return ItemResult(classification, assessment.reason, evidence)
