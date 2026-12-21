"""What the code can prove about the Job Analyst's answer."""

from app.agents.job_analyst.contract import JobAnalysis, JobRequirement
from app.agents.orchestrator import Problem
from app.agents.quotes import contains_quote, normalized

JOB_QUOTE_NOT_FOUND = "job_quote_not_found"
REPEATED_REQUIREMENT = "repeated_requirement"


def check_job_analysis(job_text: str, analysis: JobAnalysis) -> list[Problem]:
    problems: list[Problem] = []
    seen: set[str] = set()
    for position, requirement in enumerate(analysis.requirements):
        if not contains_quote(job_text, requirement.source_quote):
            message = f'O trecho "{requirement.source_quote}" não está no texto da vaga.'
            problems.append(Problem(position, JOB_QUOTE_NOT_FOUND, message))
        if normalized(requirement.text) in seen:
            message = f'O requisito "{requirement.text}" aparece mais de uma vez.'
            problems.append(Problem(position, REPEATED_REQUIREMENT, message))
        seen.add(normalized(requirement.text))
    return problems


def without_repeated(requirements: list[JobRequirement]) -> list[JobRequirement]:
    """Keeps the first of each, for what is still repeated after the second answer."""
    first_of_each: dict[str, JobRequirement] = {}
    for requirement in requirements:
        first_of_each.setdefault(normalized(requirement.text), requirement)
    return list(first_of_each.values())
