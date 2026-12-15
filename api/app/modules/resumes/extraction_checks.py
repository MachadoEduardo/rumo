"""What the code adds to the Resume Parser's answer. Nothing here fails the import: what looks
wrong becomes a warning for the person to review."""

import re
from datetime import date

from app.agents.resume_parser.contract import (
    ExtractionWarning,
    ParsedResume,
    Skill,
    SkillEvidence,
)

SAFE_LINK_PREFIXES = ("http://", "https://")


def check_extraction(parsed: ParsedResume, today: date) -> ParsedResume:
    found = [*date_warnings(parsed, today), *repeated_skill_warnings(parsed)]
    already_explained = {warning.field for warning in found}
    from_parser = [w for w in parsed.extraction_warnings if w.field not in already_explained]
    personal_information = parsed.personal_information.model_copy(
        update={"links": [link for link in parsed.personal_information.links if is_safe(link)]}
    )
    projects = [
        project.model_copy(update={"link": project.link if is_safe(project.link) else None})
        for project in parsed.projects
    ]
    return parsed.model_copy(
        update={
            "personal_information": personal_information,
            "projects": projects,
            "skills": skills_with_evidence(parsed),
            "extraction_warnings": [*from_parser, *found],
        }
    )


def is_safe(link: str | None) -> bool:
    """Links become clickable on the screen, so `javascript:` and the like are dropped."""
    return link is not None and link.lower().startswith(SAFE_LINK_PREFIXES)


def skills_with_evidence(parsed: ParsedResume) -> list[Skill]:
    experience_text = "\n".join(
        line for job in parsed.experiences for line in (job.role, *job.description)
    )
    project_text = "\n".join(
        line
        for project in parsed.projects
        for line in (project.name, *project.description, *project.technologies)
    )
    education_text = "\n".join(education.course for education in parsed.education)

    def evidence_of(skill: Skill) -> SkillEvidence:
        if mentions(experience_text, skill.name):
            return "experience"
        if mentions(project_text, skill.name):
            return "project"
        if mentions(education_text, skill.name):
            return "education"
        return "explicitly_listed"

    return [skill.model_copy(update={"evidence": evidence_of(skill)}) for skill in parsed.skills]


def mentions(text: str, name: str) -> bool:
    """Whole names only: "Java" is not in "JavaScript", nor "C" in "C++"."""
    pattern = rf"(?<!\w){re.escape(name.strip())}(?![\w+#])"
    return re.search(pattern, text, re.IGNORECASE) is not None


def is_before(first: str, second: str) -> bool:
    """Compares only what both dates have: 2019 is not before 2019-07."""
    shared = min(len(first), len(second))
    return first[:shared] < second[:shared]


def date_warnings(parsed: ParsedResume, today: date) -> list[ExtractionWarning]:
    current_month = today.strftime("%Y-%m")
    warnings: list[ExtractionWarning] = []

    def warn(field: str, message: str) -> None:
        warnings.append(ExtractionWarning(field=field, message=message))

    for section, items in (("experiences", parsed.experiences), ("education", parsed.education)):
        for index, item in enumerate(items):
            path = f"{section}.{index}"
            start, end = item.start_date, item.end_date
            if start and is_before(current_month, start):
                warn(f"{path}.start_date", "A data de início está no futuro.")
            if start and end and is_before(end, start):
                warn(f"{path}.end_date", "A data de fim é anterior à de início.")

    for index, experience in enumerate(parsed.experiences):
        path = f"experiences.{index}"
        if experience.start_date is None:
            warn(f"{path}.start_date", "Não encontramos a data de início.")
        # An expected graduation date is normal; the end of a job in the future is not.
        if experience.end_date and is_before(current_month, experience.end_date):
            warn(f"{path}.end_date", "A data de fim está no futuro.")
    return warnings


def repeated_skill_warnings(parsed: ParsedResume) -> list[ExtractionWarning]:
    seen: set[str] = set()
    warnings = []
    for index, skill in enumerate(parsed.skills):
        name = skill.name.strip().casefold()
        if name in seen:
            message = f'A competência "{skill.name}" aparece mais de uma vez.'
            warnings.append(ExtractionWarning(field=f"skills.{index}", message=message))
        seen.add(name)
    return warnings
