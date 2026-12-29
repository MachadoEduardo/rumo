"""The whole path of a person, over HTTP and through the Redis queue, with the worker's own job
handler and the recorded answers of the model."""

from contextlib import nullcontext
from datetime import timedelta
from io import BytesIO

import pytest
from docx import Document
from fastapi.testclient import TestClient
from pypdf import PdfReader
from redis import Redis
from sqlmodel import Session

from app.core.config import API_DIR, get_settings
from app.integrations.llm.llm_client import (
    LlmClient,
    LlmRequest,
    LlmResponse,
    LlmUnavailableError,
)
from app.integrations.llm.recordings import RecordedLlmClient
from app.integrations.queue.redis_job_queue import RedisJobQueue
from app.main import app
from app.modules.executions.dependencies import get_job_queue
from app.modules.executions.job_handler import handle_job
from app.modules.executions.models import (
    AgentCall,
    AgentExecution,
    AgentExecutionAttempt,
    AgentExecutionStep,
)
from app.modules.matching.models import JobMatch, JobMatchItem
from app.modules.resumes.models import Resume
from app.shared.clock import utc_now
from tests.resume_helpers import upload
from tests.storage_fakes import InMemoryFileStorage
from tests.test_match_routes import count

JOB_FILE = API_DIR.parent / "evals" / "matching" / "tech-junior" / "job.txt"
ACCOUNT = {"name": "Lívia", "email": "livia@example.com", "password": "senha-segura"}
WORKER = "worker-journey"
SHORT_WAIT = timedelta(seconds=0.1)


@pytest.fixture
def queue(api: TestClient, redis_client: Redis) -> RedisJobQueue:
    """The API puts the jobs here, and the test takes them out as the worker does."""
    queue = RedisJobQueue(redis_client, name="test")
    app.dependency_overrides[get_job_queue] = lambda: queue
    return queue


def recorded_llm() -> RecordedLlmClient:
    return RecordedLlmClient(get_settings().llm_recordings_dir)


class UnavailableOnSecondCall:
    """Answers from the recordings, but the provider is down on the second call."""

    provider = "fake"

    def __init__(self, recorded: LlmClient) -> None:
        self._recorded = recorded
        self._calls = 0

    def generate(self, request: LlmRequest) -> LlmResponse:
        self._calls += 1
        if self._calls == 2:
            raise LlmUnavailableError("the provider is down")
        return self._recorded.generate(request)


def run_next_job(db: Session, queue: RedisJobQueue, llm: LlmClient) -> None:
    reserved = queue.reserve(WORKER, SHORT_WAIT)
    assert reserved is not None, "there is no job ready in the queue"
    handle_job(queue, WORKER, reserved, lambda: nullcontext(db), llm)


def imported_resume(api: TestClient, db: Session, queue: RedisJobQueue) -> dict:
    assert api.post("/auth/register", json=ACCOUNT).status_code == 201
    uploaded = upload(api, "word.docx", "curriculo.docx")
    assert (uploaded.status_code, uploaded.json()["status"]) == (201, "importing")
    run_next_job(db, queue, recorded_llm())
    resume = api.get(f"/resumes/{uploaded.json()['id']}").json()
    assert resume["status"] == "ready_for_review"
    return resume


def start_analysis(api: TestClient, resume_id: str) -> dict:
    job_text = JOB_FILE.read_text(encoding="utf-8")
    body = {"resume_id": resume_id, "job_description": job_text}
    created = api.post("/matches", json=body)
    assert (created.status_code, created.json()["status"]) == (201, "analyzing")
    return created.json()


def test_from_the_new_account_to_the_deleted_resume(
    api: TestClient, db: Session, queue: RedisJobQueue, storage: InMemoryFileStorage
) -> None:
    resume = imported_resume(api, db, queue)
    resume_url = f"/resumes/{resume['id']}"

    # Review: name and phone are not sent to the matching agent, so the recording still answers.
    content = resume["extraction"]
    content["personal_information"] |= {"name": "Lívia Sampaio Rocha", "phone": "(31) 95555-1234"}
    confirmed = api.put(f"{resume_url}/confirmed-content", json=content)
    assert confirmed.json()["status"] == "confirmed"

    match_url = f"/matches/{start_analysis(api, resume['id'])['id']}"
    run_next_job(db, queue, recorded_llm())
    done = api.get(match_url).json()
    # Required (weight 1): 2 met, 2 partial, 2 missing. Preferred (0.5): 1 met, 1 missing.
    # 3.5 of 7.
    assert (done["status"], done["score"], done["band"]) == ("done", 50, "average")

    javascript, jest = done["items"][0], done["items"][4]
    assert (javascript["classification"], jest["classification"]) == ("missing", "missing")
    answered = api.put(
        f"{match_url}/items/{javascript['id']}/answer", json={"answer": "has_not_listed"}
    ).json()
    assert (answered["items"][0]["gap_answer"], answered["score"]) == ("has_not_listed", 50)

    requirement_url = f"/jobs/{done['job_id']}/requirements/{jest['requirement_id']}"
    assert api.patch(requirement_url, json={"removed": True}).status_code == 200
    # One required requirement less: 3.5 of 6.
    assert api.get(match_url).json()["score"] == 58

    docx_file = api.get(f"{resume_url}/ats/file?format=docx")
    pdf_file = api.get(f"{resume_url}/ats/file?format=pdf")
    assert (docx_file.status_code, pdf_file.status_code) == (200, 200)
    docx_paragraphs = Document(BytesIO(docx_file.content)).paragraphs
    docx_text = "\n".join(paragraph.text for paragraph in docx_paragraphs)
    pdf_pages = PdfReader(BytesIO(pdf_file.content)).pages
    pdf_text = "\n".join(page.extract_text() for page in pdf_pages)
    for text in (docx_text, pdf_text):
        assert "Lívia Sampaio Rocha" in text
        assert "(31) 95555-1234" in text
        assert "Agência Pequi Exemplo" in text

    # Everything that holds text of the resume, including what was sent to the model.
    copies_of_the_resume = [
        Resume,
        JobMatch,
        JobMatchItem,
        AgentExecution,
        AgentExecutionAttempt,
        AgentExecutionStep,
        AgentCall,
    ]
    assert 0 not in [count(db, model) for model in copies_of_the_resume]
    assert len(storage.files) == 1

    assert api.delete(resume_url).status_code == 204

    db.expire_all()
    assert [count(db, model) for model in copies_of_the_resume] == [0] * 7
    assert storage.files == {}
    # The job belongs to the person and stays, now without analyses.
    assert [(job["id"], job["match_count"]) for job in api.get("/jobs").json()] == [
        (done["job_id"], 0)
    ]

    assert api.post("/auth/logout").status_code == 204
    assert api.get("/jobs").status_code == 401


def test_analysis_finishes_in_the_retry_after_the_model_fails_once(
    api: TestClient, db: Session, queue: RedisJobQueue, storage: InMemoryFileStorage
) -> None:
    resume = imported_resume(api, db, queue)
    api.put(f"/resumes/{resume['id']}/confirmed-content", json=resume["extraction"])
    match = start_analysis(api, resume["id"])
    match_url = f"/matches/{match['id']}"
    llm = UnavailableOnSecondCall(recorded_llm())

    # The posting is read, and the comparison with the resume fails.
    run_next_job(db, queue, llm)

    waiting = api.get(match_url).json()
    assert (waiting["status"], waiting["requirement_count"], waiting["items"]) == (
        "analyzing",
        10,
        [],
    )
    assert (waiting["execution"]["status"], waiting["execution"]["error_code"]) == (
        "retry_scheduled",
        "llm_unavailable",
    )
    assert queue.reserve(WORKER, SHORT_WAIT) is None

    # Moves the queue's clock past the 5 seconds instead of waiting for them.
    queue.promote_due(utc_now() + timedelta(seconds=6))
    run_next_job(db, queue, llm)

    done = api.get(match_url).json()
    assert (done["status"], done["score"], len(done["items"])) == ("done", 50, 10)
    assert done["execution"]["attempt_number"] == 2
    assert len(api.get(f"/jobs/{done['job_id']}").json()["requirements"]) == 10
    assert [job["match_count"] for job in api.get("/jobs").json()] == [1]
    assert [found["id"] for found in api.get("/matches").json()] == [match["id"]]
