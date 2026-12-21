import json
from datetime import timedelta

from sqlmodel import Session, col, select

from app.integrations.llm.llm_client import LlmClient, LlmRequest, LlmResponse
from app.modules.auth.models import User
from app.modules.executions.models import AgentExecution
from app.modules.executions.processing import process_execution
from app.modules.jobs.models import JobOpportunity, JobRequirement
from app.modules.matching.analysis_flow import MATCH_ANALYZE
from app.modules.matching.models import JobMatch, JobMatchItem
from app.modules.resumes.models import Resume
from app.shared.clock import utc_now


class ScriptedLlmClient:
    """Answers with the next item of the list on every call."""

    provider = "fake"

    def __init__(self, *answers: dict) -> None:
        self._answers = list(answers)
        self.requests: list[LlmRequest] = []

    def generate(self, request: LlmRequest) -> LlmResponse:
        self.requests.append(request)
        text = json.dumps(self._answers.pop(0))
        return LlmResponse(text=text, model=request.model, input_tokens=1, output_tokens=1)


def new_match(
    db: Session, resume_content: dict, job_text: str, previous: JobMatch | None = None
) -> JobMatch:
    """A match waiting to be processed. With `previous`, the same resume and job again."""
    if previous is None:
        user = User(name="Ana", email="ana@example.com", password_hash="unused")
        db.add(user)
        db.flush()
        resume = Resume(user_id=user.id, title="CV", file_key="resumes/1.pdf", file_type="pdf")
        job = JobOpportunity(user_id=user.id, description=job_text)
        db.add_all([resume, job])
        db.flush()
        user_id, resume_id, job_id, created_at = user.id, resume.id, job.id, utc_now()
    else:
        user_id = db.get_one(JobOpportunity, previous.job_id).user_id
        resume_id, job_id = previous.resume_id, previous.job_id
        created_at = previous.created_at + timedelta(minutes=1)
    execution = AgentExecution(user_id=user_id, flow_type=MATCH_ANALYZE)
    db.add(execution)
    db.flush()
    match = JobMatch(
        job_id=job_id,
        resume_id=resume_id,
        execution_id=execution.id,
        resume_content=resume_content,
        resume_confirmed_at=utc_now(),
        created_at=created_at,
    )
    db.add(match)
    db.commit()
    return match


def run_match(db: Session, match: JobMatch, llm: LlmClient) -> AgentExecution:
    execution = db.get_one(AgentExecution, match.execution_id)
    process_execution(db, execution.id, lambda execution_id: None, llm)
    return execution


def saved_items(db: Session, match: JobMatch) -> list[tuple[JobRequirement, JobMatchItem]]:
    query = (
        select(JobRequirement, JobMatchItem)
        .join(JobMatchItem)
        .where(JobMatchItem.match_id == match.id)
        .order_by(col(JobRequirement.position))
    )
    return list(db.exec(query))
