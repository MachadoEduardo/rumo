"""The `match.analyze` flow: read the job posting, compare the resume with it, check the answer
and save one item per requirement. Rows are only added after the last model call of a step,
because recording a call commits whatever is pending in the session."""

from uuid import UUID

from sqlmodel import Session, col, delete, select

from app.agents.job_analyst.agent import analyze_job
from app.agents.job_analyst.checks import check_job_analysis, without_repeated
from app.agents.matching.agent import assess_match
from app.agents.matching.checks import (
    INCONSISTENT_CLASSIFICATION,
    RESUME_EVIDENCE_NOT_FOUND,
    WRONG_REQUIREMENTS,
    check_assessment,
)
from app.agents.matching.contract import MatchAssessment, RequirementToAssess
from app.agents.orchestrator import Problem, run_checked
from app.agents.resume_parser.contract import ParsedResume
from app.core.config import get_settings
from app.integrations.llm.llm_client import LlmInvalidResponseError
from app.modules.executions.flows import ExecutionContext, Flow, PermanentExecutionError
from app.modules.jobs.models import JobOpportunity, JobRequirement, RequirementUncertainty
from app.modules.matching.models import (
    Classification,
    GapAnswer,
    ItemUncertainty,
    JobMatch,
    JobMatchItem,
)
from app.modules.matching.result_rules import apply_rules

MATCH_ANALYZE = "match.analyze"
# When an item has more than one problem, the first of these is the one shown.
UNCERTAINTY_BY_PRIORITY = (RESUME_EVIDENCE_NOT_FOUND, INCONSISTENT_CLASSIFICATION)
# "It is in my resume" contests one analysis in particular, so it is not carried over.
INHERITED_ANSWERS = (GapAnswer.HAS_NOT_LISTED, GapAnswer.DOES_NOT_HAVE)
GAPS = (Classification.PARTIAL, Classification.MISSING)


def analyze_match(context: ExecutionContext) -> None:
    with context.step("analyzing_job"):
        match = find_match(context)
        if not job_requirements(context.db, match.job_id):
            analyze_posting(context, match.job_id)

    with context.step("comparing_requirements"):
        match = find_match(context)
        requirements = job_requirements(context.db, match.job_id)
        resume = ParsedResume.model_validate(match.resume_content)
        assessment, problems = compare(context, requirements, resume)

    with context.step("checking_result"):
        match = find_match(context)
        save_items(context.db, match, requirements, resume, assessment, problems)


def find_match(context: ExecutionContext) -> JobMatch:
    query = select(JobMatch).where(JobMatch.execution_id == context.execution_id)
    match = context.db.exec(query).first()
    if match is None:
        raise PermanentExecutionError("The match was deleted", code="match_not_found")
    return match


def job_requirements(db: Session, job_id: UUID) -> list[JobRequirement]:
    """Removed ones included: the person can restore them, and the item has to exist."""
    query = (
        select(JobRequirement)
        .where(JobRequirement.job_id == job_id)
        .order_by(col(JobRequirement.position))
    )
    return list(db.exec(query))


def analyze_posting(context: ExecutionContext, job_id: UUID) -> None:
    job = context.db.get_one(JobOpportunity, job_id)
    llm, model, description = context.llm, get_settings().llm_model, job.description
    analysis, problems = run_checked(
        lambda found: analyze_job(llm, model, description, found),
        lambda answer: check_job_analysis(description, answer),
    )
    if not analysis.is_job_posting:
        raise PermanentExecutionError("The text is not a job posting", code="not_a_job_posting")
    requirements = without_repeated(analysis.requirements)
    if not requirements:
        raise PermanentExecutionError("No requirements", code="job_without_requirements")

    # By quote, not by position: dropping a repeated requirement moves the positions.
    unfound_quotes = {
        analysis.requirements[problem.position].source_quote
        for problem in problems
        if problem.code == RequirementUncertainty.JOB_QUOTE_NOT_FOUND
    }
    job.title, job.company = analysis.title, analysis.company
    context.db.add(job)
    context.db.add_all(
        JobRequirement(
            job_id=job_id,
            position=position,
            uncertain_reason=(
                RequirementUncertainty.JOB_QUOTE_NOT_FOUND
                if requirement.source_quote in unfound_quotes
                else None
            ),
            **requirement.model_dump(),
        )
        for position, requirement in enumerate(requirements)
    )


def compare(
    context: ExecutionContext, requirements: list[JobRequirement], resume: ParsedResume
) -> tuple[MatchAssessment, list[Problem]]:
    asked = [
        RequirementToAssess(
            position=r.position,
            text=r.text,
            category=r.category,
            min_experience_months=r.min_experience_months,
        )
        for r in requirements
    ]
    llm, model = context.llm, get_settings().llm_model
    assessment, problems = run_checked(
        lambda found: assess_match(llm, model, asked, resume, found),
        lambda answer: check_assessment(asked, resume, answer),
    )
    if any(problem.code == WRONG_REQUIREMENTS for problem in problems):
        raise LlmInvalidResponseError("Requirements missing or left over in the second answer")
    return assessment, problems


def uncertainty_of(position: int, problems: list[Problem]) -> ItemUncertainty | None:
    codes = {problem.code for problem in problems if problem.position == position}
    return next((ItemUncertainty(code) for code in UNCERTAINTY_BY_PRIORITY if code in codes), None)


def previous_answers(db: Session, match: JobMatch) -> dict[UUID, GapAnswer]:
    """Answers of the last finished analysis of the same resume and job, by requirement."""
    previous = db.exec(
        select(JobMatch.id)
        .join(JobMatchItem)
        .where(
            JobMatch.job_id == match.job_id,
            JobMatch.resume_id == match.resume_id,
            JobMatch.created_at < match.created_at,
        )
        .order_by(col(JobMatch.created_at).desc())
    ).first()
    query = select(JobMatchItem).where(
        JobMatchItem.match_id == previous, col(JobMatchItem.gap_answer).in_(INHERITED_ANSWERS)
    )
    return {item.requirement_id: item.gap_answer for item in db.exec(query)}


def save_items(
    db: Session,
    match: JobMatch,
    requirements: list[JobRequirement],
    resume: ParsedResume,
    assessment: MatchAssessment,
    problems: list[Problem],
) -> None:
    """Replaces the items in one transaction, so running the step again duplicates nothing."""
    assessed = {item.position: item for item in assessment.items}
    answers = previous_answers(db, match)
    reference_date = match.created_at.date()
    db.exec(delete(JobMatchItem).where(col(JobMatchItem.match_id) == match.id))
    for requirement in requirements:
        result = apply_rules(
            assessed[requirement.position],
            requirement.text,
            requirement.category,
            requirement.min_experience_months,
            resume,
            reference_date,
        )
        db.add(
            JobMatchItem(
                match_id=match.id,
                requirement_id=requirement.id,
                classification=result.classification,
                reason=result.reason,
                evidence=[evidence.model_dump() for evidence in result.evidence],
                experience_months=result.experience_months,
                uncertain_reason=uncertainty_of(requirement.position, problems),
                gap_answer=(answers.get(requirement.id) if result.classification in GAPS else None),
            )
        )


def find_match_id(db: Session, execution_id: UUID) -> UUID | None:
    query = select(JobMatch.id).where(JobMatch.execution_id == execution_id)
    return db.exec(query).first()


MATCH_ANALYZE_FLOW = Flow(
    flow_type=MATCH_ANALYZE,
    step_keys=("analyzing_job", "comparing_requirements", "checking_result"),
    run=analyze_match,
    find_subject=find_match_id,
)
