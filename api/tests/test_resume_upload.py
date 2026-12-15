from collections.abc import Iterator
from uuid import UUID

import pytest
from fastapi.testclient import TestClient
from httpx2 import Response
from redis import Redis
from sqlmodel import Session, select

from app.agents.resume_parser.contract import ParsedResume
from app.integrations.queue.job_queue import Job
from app.integrations.queue.redis_job_queue import RedisJobQueue
from app.integrations.storage.build import get_file_storage
from app.main import app
from app.modules.auth.models import User
from app.modules.executions.dependencies import get_job_queue
from app.modules.executions.models import AgentExecution
from app.modules.executions.processing import process_execution
from app.modules.executions.service import describe_execution
from app.modules.resumes import import_flow
from app.modules.resumes.models import Resume
from app.modules.resumes.service import title_from
from tests.llm_fakes import FakeLlmClient
from tests.storage_fakes import InMemoryFileStorage, UnavailableFileStorage
from tests.test_extraction_checks import parsed_resume, skill
from tests.test_resume_documents import sample

READY_KEY = "rumo:queue:test:ready"


class BrokenQueue:
    def enqueue(self, job: Job) -> None:
        raise ConnectionError("Redis is down")


@pytest.fixture
def storage(api: TestClient, monkeypatch: pytest.MonkeyPatch) -> Iterator[InMemoryFileStorage]:
    storage = InMemoryFileStorage()
    app.dependency_overrides[get_file_storage] = lambda: storage
    monkeypatch.setattr(import_flow, "get_file_storage", lambda: storage)
    yield storage


@pytest.fixture
def signed_in(api: TestClient, redis_client: Redis, storage: InMemoryFileStorage) -> TestClient:
    app.dependency_overrides[get_job_queue] = lambda: RedisJobQueue(redis_client, name="test")
    account = {"name": "Ana", "email": "ana@example.com", "password": "senha-segura"}
    assert api.post("/auth/register", json=account).status_code == 201
    return api


def upload(api: TestClient, name: str = "one_column.pdf", file_name: str = "cv.pdf") -> Response:
    return api.post("/resumes", files={"file": (file_name, sample(name))})


def assert_nothing_was_left(db: Session, storage: InMemoryFileStorage, resumes: int = 0) -> None:
    assert len(db.exec(select(Resume)).all()) == resumes
    assert len(db.exec(select(AgentExecution)).all()) == resumes
    assert len(storage.files) == resumes


def test_upload_stores_the_file_and_enqueues_the_import(
    signed_in: TestClient, db: Session, storage: InMemoryFileStorage, redis_client: Redis
) -> None:
    response = upload(signed_in, "word.docx", "Currículo Lívia.pdf")

    assert response.status_code == 201
    body = response.json()
    assert (body["title"], body["file_type"]) == ("Currículo Lívia", "docx")
    assert (body["execution"]["flow_type"], body["execution"]["status"]) == (
        "resume.import",
        "pending",
    )
    resume = db.exec(select(Resume)).one()
    owner = db.exec(select(User)).one()
    assert resume.file_key == f"resumes/{owner.id}/{resume.id}.docx"
    assert storage.files == {resume.file_key: sample("word.docx")}
    job = Job(execution_id=UUID(body["execution"]["id"]))
    assert redis_client.lrange(READY_KEY, 0, -1) == [job.to_message()]


def test_upload_requires_a_session(api: TestClient, storage: InMemoryFileStorage) -> None:
    assert upload(api).status_code == 401
    assert storage.files == {}


def test_rejected_file_explains_the_reason(
    signed_in: TestClient, db: Session, storage: InMemoryFileStorage
) -> None:
    response = signed_in.post("/resumes", files={"file": ("cv.pdf", b"plain text")})

    assert response.status_code == 415
    assert response.json()["detail"] == {
        "code": "unsupported_file_type",
        "message": "Envie o currículo em PDF ou DOCX.",
    }
    assert_nothing_was_left(db, storage)


def test_second_upload_during_an_import_leaves_nothing_behind(
    signed_in: TestClient, db: Session, storage: InMemoryFileStorage
) -> None:
    upload(signed_in)

    response = upload(signed_in)

    assert response.status_code == 409
    assert response.json()["detail"]["code"] == "execution_in_progress"
    assert_nothing_was_left(db, storage, resumes=1)


def test_queue_failure_leaves_nothing_behind(
    signed_in: TestClient, db: Session, storage: InMemoryFileStorage
) -> None:
    app.dependency_overrides[get_job_queue] = BrokenQueue

    response = upload(signed_in)

    assert response.status_code == 503
    assert response.json()["detail"]["code"] == "queue_unavailable"
    assert_nothing_was_left(db, storage)


def test_storage_failure_saves_nothing(
    signed_in: TestClient, db: Session, storage: InMemoryFileStorage
) -> None:
    app.dependency_overrides[get_file_storage] = UnavailableFileStorage

    response = upload(signed_in)

    assert response.status_code == 503
    assert response.json()["detail"]["code"] == "storage_unavailable"
    assert_nothing_was_left(db, storage)


@pytest.mark.parametrize(
    ("file_name", "title"),
    [
        ("Currículo 2026.final.pdf", "Currículo 2026.final"),
        ("../../etc/passwd", "passwd"),
        ("a" * 300 + ".pdf", "a" * 120),
        ("nome\x00.pdf", "nome"),
        (None, "Currículo"),
    ],
)
def test_title_comes_from_the_file_name(file_name: str | None, title: str) -> None:
    assert title_from(file_name) == title


def run_import(db: Session, answer: str = "{}") -> tuple[AgentExecution, FakeLlmClient]:
    execution = db.exec(select(AgentExecution)).one()
    llm = FakeLlmClient(answer)
    process_execution(db, execution.id, lambda execution_id: None, llm)
    return execution, llm


def test_import_saves_the_text_and_the_checked_extraction(
    signed_in: TestClient, db: Session
) -> None:
    upload(signed_in)
    answer = parsed_resume(
        links=["https://example.com/marina", "javascript:alert(1)"],
        skills=[skill("Python"), skill("python")],
    )

    execution, llm = run_import(db, answer.model_dump_json())

    assert execution.status == "succeeded"
    assert "<curriculo>\nMarina Duarte" in llm.requests[0].user_prompt
    resume = db.exec(select(Resume)).one()
    assert resume.extracted_text.startswith("Marina Duarte")
    extraction = ParsedResume.model_validate(resume.extraction)
    assert extraction.personal_information.links == ["https://example.com/marina"]
    assert [warning.field for warning in extraction.extraction_warnings] == ["skills.1"]


def test_answer_outside_the_contract_is_retried_and_saves_nothing(
    signed_in: TestClient, db: Session
) -> None:
    upload(signed_in)

    execution, _ = run_import(db, '{"skills": "Python"}')

    assert execution.status == "retry_scheduled"
    assert describe_execution(db, execution).error_code == "llm_invalid_response"
    resume = db.exec(select(Resume)).one()
    assert (resume.extracted_text, resume.extraction) == (None, None)


def test_import_of_a_scanned_pdf_fails_before_calling_the_model(
    signed_in: TestClient, db: Session
) -> None:
    upload(signed_in, "scanned.pdf")

    execution, llm = run_import(db)

    assert execution.status == "failed"
    assert describe_execution(db, execution).error_code == "resume_no_text"
    assert llm.requests == []


def test_import_of_a_deleted_resume_fails_without_retrying(
    signed_in: TestClient, db: Session
) -> None:
    upload(signed_in)
    db.delete(db.exec(select(Resume)).one())
    db.commit()

    execution, _ = run_import(db)

    assert execution.status == "failed"
    assert describe_execution(db, execution).error_code == "resume_not_found"
