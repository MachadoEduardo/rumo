from app.agents.job_analyst.agent import analyze_job
from app.agents.job_analyst.checks import (
    JOB_QUOTE_NOT_FOUND,
    REPEATED_REQUIREMENT,
    check_job_analysis,
    without_repeated,
)
from app.agents.job_analyst.contract import JobAnalysis, JobRequirement
from app.agents.orchestrator import Problem
from tests.llm_fakes import FakeLlmClient

JOB_TEXT = "Buscamos pessoa desenvolvedora.\nDomínio de   Python é essencial."


def requirement(text: str = "Python", quote: str = "domínio de python") -> JobRequirement:
    return JobRequirement(
        text=text,
        source_quote=quote,
        type="required",
        category="technical",
        min_experience_months=None,
    )


def analysis(*requirements: JobRequirement) -> JobAnalysis:
    return JobAnalysis(
        is_job_posting=True, title=None, company=None, requirements=list(requirements)
    )


def test_quote_from_the_posting_passes_despite_case_and_spaces() -> None:
    assert check_job_analysis(JOB_TEXT, analysis(requirement())) == []


def test_invented_quote_and_repeated_requirement_are_reported() -> None:
    answer = analysis(requirement(), requirement("python"), requirement("Java", "Java avançado"))

    problems = check_job_analysis(JOB_TEXT, answer)

    assert [(p.position, p.code) for p in problems] == [
        (1, REPEATED_REQUIREMENT),
        (2, JOB_QUOTE_NOT_FOUND),
    ]
    assert [r.text for r in without_repeated(answer.requirements)] == ["Python", "Java"]


def test_values_the_database_would_refuse_are_cleaned() -> None:
    answer = JobAnalysis(is_job_posting=True, title="  ", company="x" * 200, requirements=[])
    no_time = JobRequirement.model_validate(
        requirement().model_dump() | {"min_experience_months": 0}
    )

    assert (answer.title, len(answer.company), no_time.min_experience_months) == (None, 160, None)


def test_posting_goes_inside_its_tags_and_problems_after_them() -> None:
    llm = FakeLlmClient(analysis().model_dump_json())

    analyze_job(llm, "test-model", JOB_TEXT, [Problem(0, "code", "Trecho não encontrado.")])

    prompt = llm.requests[0].user_prompt
    assert prompt.startswith(f"<vaga>\n{JOB_TEXT}\n</vaga>")
    assert prompt.endswith("- Trecho não encontrado.")
