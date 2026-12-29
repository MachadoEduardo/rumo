"""The public demonstration: a temporary account per visitor, with a fictional resume and job."""

from datetime import timedelta
from uuid import UUID

import pytest
from fastapi.testclient import TestClient
from redis import Redis
from sqlmodel import Session, col, select

from app.core.config import API_DIR, get_settings
from app.integrations.llm.recordings import RecordedLlmClient
from app.integrations.queue.redis_job_queue import RedisJobQueue
from app.main import app
from app.modules.auth.models import User
from app.modules.demo import service
from app.modules.executions.dependencies import get_job_queue
from app.modules.executions.models import AgentCall, AgentExecution
from app.modules.executions.processing import process_execution
from app.modules.jobs.models import JobOpportunity
from app.modules.matching import service as matching_service
from app.modules.matching.models import JobMatch, JobMatchItem
from app.modules.resumes.models import Resume
from app.shared.clock import utc_now
from tests.resume_helpers import BrokenQueue, upload
from tests.storage_fakes import InMemoryFileStorage
from tests.test_match_routes import code, count

EVERY_DEMO_TABLE = (User, Resume, JobOpportunity, JobMatch, AgentExecution)


@pytest.fixture
def demo(
    api: TestClient,
    redis_client: Redis,
    storage: InMemoryFileStorage,
    monkeypatch: pytest.MonkeyPatch,
) -> TestClient:
    app.dependency_overrides[get_job_queue] = lambda: RedisJobQueue(redis_client, name="test")
    monkeypatch.setattr(get_settings(), "demo_mode", True)
    return api


def run_analysis(api: TestClient, db: Session, match_id: str) -> dict:
    execution_id = UUID(api.get(f"/matches/{match_id}").json()["execution"]["id"])
    process_execution(db, execution_id, RecordedLlmClient(get_settings().llm_recordings_dir))
    return api.get(f"/matches/{match_id}").json()


def age_accounts(db: Session, age: timedelta) -> None:
    for user in db.exec(select(User)):
        user.created_at = utc_now() - age
        db.add(user)
    db.commit()


def test_example_files_are_the_ones_with_recorded_answers() -> None:
    original = API_DIR.parent / "evals" / "matching" / "tech-senior"

    for name in ("resume.json", "job.txt"):
        assert (service.EXAMPLE_DIR / name).read_bytes() == (original / name).read_bytes()


def test_visitor_gets_an_analyzed_example_and_keeps_the_same_account(
    demo: TestClient, db: Session, storage: InMemoryFileStorage
) -> None:
    started = demo.post("/demo")

    assert started.status_code == 201
    session = started.json()
    assert session["user"]["name"] == "Visitante"
    match = run_analysis(demo, db, session["match_id"])
    assert match["status"] == "done"
    assert match["score"] > 0
    resume = demo.get(f"/resumes/{match['resume_id']}").json()
    assert resume["status"] == "confirmed"
    pdf = (service.EXAMPLE_DIR / "resume.pdf").read_bytes()
    assert demo.get(f"/resumes/{match['resume_id']}/file").content == pdf
    assert demo.get(f"/resumes/{match['resume_id']}/formatting").json() == {"issues": []}
    # The saved job has a recorded answer too, so it can be analyzed again.
    again = demo.post(
        "/matches", json={"resume_id": match["resume_id"], "job_id": match["job_id"]}
    ).json()
    assert run_analysis(demo, db, again["id"])["status"] == "done"

    reused = demo.post("/demo").json()

    assert reused == {"user": session["user"], "match_id": again["id"]}
    assert count(db, User) == 1
    # No password opens the account, and trying one is an ordinary refusal.
    login = {"email": session["user"]["email"], "password": "qualquer-senha"}
    refused = demo.post("/auth/login", json=login)
    assert (refused.status_code, code(refused)) == (401, "invalid_credentials")


def test_one_visitor_does_not_see_the_data_of_another(demo: TestClient) -> None:
    first = demo.post("/demo").json()
    demo.cookies.clear()

    second = demo.post("/demo").json()

    assert second["user"]["id"] != first["user"]["id"]
    assert [match["id"] for match in demo.get("/matches").json()] == [second["match_id"]]
    assert demo.get(f"/matches/{first['match_id']}").status_code == 404


def test_personal_data_cannot_be_sent_in_the_demonstration(demo: TestClient, db: Session) -> None:
    match = demo.get(f"/matches/{demo.post('/demo').json()['match_id']}").json()
    resume_url = f"/resumes/{match['resume_id']}"
    account = {"name": "Ana", "email": "ana@example.com", "password": "senha-segura"}
    pasted = {"resume_id": match["resume_id"], "job_description": match["job_description"]}

    answers = [
        demo.post("/auth/register", json=account),
        upload(demo),
        demo.post(f"{resume_url}/imports"),
        demo.put(f"{resume_url}/confirmed-content", json={}),
        demo.post("/matches", json=pasted),
        demo.patch(f"/jobs/{match['job_id']}", json={"title": "Vaga da Ana"}),
    ]

    refusals = [(answer.status_code, code(answer)) for answer in answers]
    assert refusals == [(403, "closed_in_demo")] * len(answers)
    assert [count(db, model) for model in (User, Resume, JobMatch)] == [1, 1, 1]


def test_there_is_no_demonstration_with_the_mode_off(
    demo: TestClient, db: Session, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(get_settings(), "demo_mode", False)

    response = demo.post("/demo")

    assert (response.status_code, code(response)) == (404, "demo_unavailable")
    assert count(db, User) == 0


def test_starting_deletes_only_the_expired_demonstration_accounts(
    demo: TestClient, db: Session, storage: InMemoryFileStorage
) -> None:
    person = User(name="Ana", email="ana@example.com", password_hash="unused")
    db.add(person)
    db.commit()
    expired = demo.post("/demo").json()
    run_analysis(demo, db, expired["match_id"])
    assert count(db, JobMatchItem) > 0 and count(db, AgentCall) > 0
    age_accounts(db, timedelta(hours=25))

    # Still with the cookie of the expired account, which may disappear at any moment.
    fresh = demo.post("/demo").json()

    emails = db.exec(select(User.email).order_by(col(User.created_at))).all()
    assert emails == ["ana@example.com", fresh["user"]["email"]]
    assert [count(db, model) for model in (Resume, JobOpportunity, JobMatch)] == [1, 1, 1]
    assert count(db, AgentExecution) == 1
    assert (count(db, JobMatchItem), count(db, AgentCall)) == (0, 0)
    assert [key.split("/")[1] for key in storage.files] == [fresh["user"]["id"]]


def test_no_new_account_past_the_limit(
    demo: TestClient, db: Session, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(service, "MAX_DEMO_ACCOUNTS", 1)
    demo.post("/demo")
    demo.cookies.clear()

    refused = demo.post("/demo")

    assert (refused.status_code, code(refused)) == (429, "demo_full")
    assert count(db, User) == 1


def test_queue_down_leaves_no_account_job_or_file(
    demo: TestClient, db: Session, storage: InMemoryFileStorage
) -> None:
    app.dependency_overrides[get_job_queue] = BrokenQueue

    response = demo.post("/demo")

    assert (response.status_code, code(response)) == (503, "queue_unavailable")
    assert [count(db, model) for model in EVERY_DEMO_TABLE] == [0] * len(EVERY_DEMO_TABLE)
    assert storage.files == {}


def test_one_account_cannot_analyze_without_limit(
    demo: TestClient, db: Session, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(matching_service, "MAX_DEMO_MATCHES", 1)
    match = run_analysis(demo, db, demo.post("/demo").json()["match_id"])

    refused = demo.post(
        "/matches", json={"resume_id": match["resume_id"], "job_id": match["job_id"]}
    )

    assert (refused.status_code, code(refused)) == (429, "demo_match_limit")
    assert count(db, JobMatch) == 1
