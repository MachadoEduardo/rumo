from fastapi.testclient import TestClient
from httpx2 import Response
from sqlmodel import Session, col, select

from app.integrations.queue.job_queue import Job
from app.modules.executions.models import AgentExecution
from app.modules.executions.processing import process_execution
from tests.llm_fakes import FakeLlmClient
from tests.test_resume_documents import sample


class BrokenQueue:
    def enqueue(self, job: Job) -> None:
        raise ConnectionError("Redis is down")


def upload(api: TestClient, name: str = "one_column.pdf", file_name: str = "cv.pdf") -> Response:
    return api.post("/resumes", files={"file": (file_name, sample(name))})


def run_import(db: Session, answer: str = "{}") -> tuple[AgentExecution, FakeLlmClient]:
    execution = db.exec(
        select(AgentExecution).order_by(col(AgentExecution.created_at).desc())
    ).first()
    llm = FakeLlmClient(answer)
    process_execution(db, execution.id, lambda execution_id: None, llm)
    return execution, llm
