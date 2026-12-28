import uuid

import pytest
from fastapi.testclient import TestClient
from httpx2 import Response
from sqlalchemy import event
from sqlmodel import Session, func, select

from app.main import app
from app.modules.auth.models import User
from app.modules.executions.dependencies import get_job_queue
from app.modules.executions.models import AgentCall, AgentExecution
from app.modules.executions.processing import process_execution
from app.modules.jobs.models import JobOpportunity
from app.modules.matching.models import JobMatch
from app.modules.resumes.models import Resume
from app.shared.clock import utc_now
from tests.match_helpers import ScriptedLlmClient
from tests.resume_helpers import BrokenQueue
from tests.test_match_flow import ANALYSIS, ASSESSMENT, JOB_TEXT, RESUME, item

LONG_JOB_TEXT = JOB_TEXT + " Trabalhamos em um time pequeno." * 6


@pytest.fixture
def resume_id(signed_in: TestClient, db: Session) -> str:
    user = db.exec(select(User)).one()
    resume = Resume(
        user_id=user.id,
        title="CV",
        file_key="resumes/1.pdf",
        file_type="pdf",
        confirmed_content=RESUME,
        confirmed_at=utc_now(),
    )
    db.add(resume)
    db.commit()
    return str(resume.id)


def create(api: TestClient, resume_id: str, **body: str) -> Response:
    body = body or {"job_description": LONG_JOB_TEXT}
    return api.post("/matches", json={"resume_id": resume_id, **body})


def run(db: Session, match: dict, *answers: dict) -> None:
    execution_id = uuid.UUID(match["execution"]["id"])
    process_execution(db, execution_id, lambda _: None, ScriptedLlmClient(*answers))


def analyzed(api: TestClient, db: Session, resume_id: str) -> dict:
    match = create(api, resume_id).json()
    run(db, match, ANALYSIS, ASSESSMENT)
    return api.get(f"/matches/{match['id']}").json()


def count(db: Session, model: type) -> int:
    return db.exec(select(func.count()).select_from(model)).one()


def code(response: Response) -> str:
    return response.json()["detail"]["code"]


def test_new_match_is_analyzing_and_then_has_a_score(
    signed_in: TestClient, db: Session, resume_id: str
) -> None:
    created = create(signed_in, resume_id)
    assert created.status_code == 201
    match = created.json()
    assert (match["status"], match["score"], match["items"]) == ("analyzing", None, [])

    run(db, match, ANALYSIS, ASSESSMENT)
    done = signed_in.get(f"/matches/{match['id']}").json()

    # Python met (weight 1) and Docker only listed (weight 0.5, half): 1.25 of 1.5.
    assert (done["status"], done["score"], done["band"]) == ("done", 83, "good")
    assert done["score_parts"]["preferred"] == {"weight": 0.5, "earned": 0.25, "total": 0.5}
    assert done["job"]["title"] == "Desenvolvedora"
    assert [(i["text"], round(i["points"])) for i in done["items"]] == [
        ("Python", 0),
        ("Docker", 17),
    ]
    assert done["items"][0]["evidence"] == [
        {"source": "Desenvolvedora, Empresa", "quote": "APIs em Python"}
    ]


def test_requirements_are_counted_before_there_are_items(
    signed_in: TestClient, db: Session, resume_id: str
) -> None:
    match = create(signed_in, resume_id).json()
    assert match["requirement_count"] == 0

    run(db, match, ANALYSIS, {})
    halfway = signed_in.get(f"/matches/{match['id']}").json()

    assert (halfway["requirement_count"], halfway["items"]) == (2, [])


@pytest.mark.parametrize(
    ("text", "error"), [("curto", "job_text_too_short"), ("a" * 15_001, "job_text_too_long")]
)
def test_job_text_out_of_bounds_saves_nothing(
    signed_in: TestClient, db: Session, resume_id: str, text: str, error: str
) -> None:
    response = create(signed_in, resume_id, job_description=text)

    assert (response.status_code, code(response)) == (422, error)
    assert count(db, JobOpportunity) == 0


@pytest.mark.parametrize("length", [200, 15_000])
def test_job_text_limits_do_not_count_the_spaces_around_it(
    signed_in: TestClient, db: Session, resume_id: str, length: int
) -> None:
    response = create(signed_in, resume_id, job_description=f"  {'a' * length}\n")

    assert response.status_code == 201
    assert db.exec(select(JobOpportunity)).one().description == "a" * length


def test_resume_has_to_be_confirmed(signed_in: TestClient, db: Session, resume_id: str) -> None:
    resume = db.get_one(Resume, uuid.UUID(resume_id))
    resume.confirmed_content = resume.confirmed_at = None
    db.commit()

    response = create(signed_in, resume_id)

    assert (response.status_code, code(response)) == (409, "resume_not_confirmed")


def test_second_analysis_at_once_points_to_the_running_one(
    signed_in: TestClient, db: Session, resume_id: str
) -> None:
    running = create(signed_in, resume_id).json()

    response = create(signed_in, resume_id)

    assert (response.status_code, code(response)) == (409, "execution_in_progress")
    assert response.json()["detail"]["active_execution"] == {
        "flow_type": "match.analyze",
        "subject_id": running["id"],
    }
    assert (count(db, JobOpportunity), count(db, JobMatch)) == (1, 1)


def test_queue_failure_leaves_no_row(signed_in: TestClient, db: Session, resume_id: str) -> None:
    app.dependency_overrides[get_job_queue] = BrokenQueue

    response = create(signed_in, resume_id)

    assert (response.status_code, code(response)) == (503, "queue_unavailable")
    assert [count(db, model) for model in (JobOpportunity, JobMatch, AgentExecution)] == [0, 0, 0]


def test_queue_failure_keeps_a_job_that_was_already_saved(
    signed_in: TestClient, db: Session, resume_id: str
) -> None:
    first = analyzed(signed_in, db, resume_id)
    app.dependency_overrides[get_job_queue] = BrokenQueue

    response = create(signed_in, resume_id, job_id=first["job_id"])

    assert (response.status_code, code(response)) == (503, "queue_unavailable")
    assert [count(db, model) for model in (JobOpportunity, JobMatch, AgentExecution)] == [1, 1, 1]


def test_only_a_failed_analysis_can_be_retried(
    signed_in: TestClient, db: Session, resume_id: str
) -> None:
    match = create(signed_in, resume_id).json()
    early = signed_in.post(f"/matches/{match['id']}/retries")
    assert (early.status_code, code(early)) == (409, "match_not_failed")
    not_a_job = ANALYSIS | {"is_job_posting": False}
    run(db, match, not_a_job)

    retried = signed_in.post(f"/matches/{match['id']}/retries")

    assert (retried.status_code, retried.json()["status"]) == (201, "analyzing")
    assert retried.json()["execution"]["id"] != match["execution"]["id"]
    assert count(db, AgentExecution) == 1


def test_answer_is_saved_only_for_a_gap(signed_in: TestClient, db: Session, resume_id: str) -> None:
    match = analyzed(signed_in, db, resume_id)
    python, docker = (f"/matches/{match['id']}/items/{i['id']}/answer" for i in match["items"])

    refused = signed_in.put(python, json={"answer": "does_not_have"})
    saved = signed_in.put(docker, json={"answer": "does_not_have"}).json()
    cleared = signed_in.put(docker, json={"answer": None}).json()

    assert (refused.status_code, code(refused)) == (422, "item_not_a_gap")
    assert saved["items"][1]["gap_answer"] == "does_not_have"
    assert saved["score"] == match["score"]
    assert cleared["items"][1]["gap_answer"] is None


def test_correcting_the_job_changes_the_score(
    signed_in: TestClient, db: Session, resume_id: str
) -> None:
    match = analyzed(signed_in, db, resume_id)
    docker = match["items"][1]["requirement_id"]
    url = f"/jobs/{match['job_id']}/requirements/{docker}"

    assert signed_in.patch(url, json={"removed": True}).status_code == 200
    without = signed_in.get(f"/matches/{match['id']}").json()
    signed_in.patch(url, json={"removed": False, "type": "required"})
    required = signed_in.get(f"/matches/{match['id']}").json()

    assert (without["score"], without["items"][1]["is_removed"]) == (100, True)
    assert required["score"] == 75


def test_job_names_can_be_edited_and_cleared(
    signed_in: TestClient, db: Session, resume_id: str
) -> None:
    url = f"/jobs/{analyzed(signed_in, db, resume_id)['job_id']}"

    job = signed_in.patch(url, json={"company": "  Loja  "}).json()
    cleared = signed_in.patch(url, json={"title": ""}).json()

    assert (job["title"], job["company"]) == ("Desenvolvedora", "Loja")
    assert (cleared["title"], cleared["company"]) == (None, "Loja")


def test_analyzing_again_shows_the_previous_score_and_the_newer_analysis(
    signed_in: TestClient, db: Session, resume_id: str
) -> None:
    first = analyzed(signed_in, db, resume_id)
    again = create(signed_in, resume_id, job_id=first["job_id"]).json()
    run(db, again, {"items": [item(0, "missing"), item(1, "missing")]})

    second = signed_in.get(f"/matches/{again['id']}").json()
    old = signed_in.get(f"/matches/{first['id']}").json()

    assert (second["score"], second["previous_score"], second["newer_match_id"]) == (17, 83, None)
    assert old["newer_match_id"] == second["id"]


def test_lists_show_state_order_and_filter(
    signed_in: TestClient, db: Session, resume_id: str
) -> None:
    done = analyzed(signed_in, db, resume_id)
    failed = create(signed_in, resume_id).json()
    run(db, failed, ANALYSIS | {"is_job_posting": False})
    running = create(signed_in, resume_id).json()

    jobs = signed_in.get("/jobs").json()
    only_done = signed_in.get("/matches", params={"status": "done", "limit": 5}).json()

    assert [(j["id"], j["latest_match"], j["match_count"]) for j in jobs] == [
        (running["job_id"], {"status": "analyzing", "score": None, "band": None}, 1),
        (failed["job_id"], {"status": "failed", "score": None, "band": None}, 1),
        (done["job_id"], {"status": "done", "score": 83, "band": "good"}, 1),
    ]
    assert [m["id"] for m in only_done] == [done["id"]]
    assert signed_in.get("/resumes").json()[0]["match_count"] == 3


def test_list_has_a_score_only_for_finished_analyses(
    signed_in: TestClient, db: Session, resume_id: str
) -> None:
    done = analyzed(signed_in, db, resume_id)
    running = create(signed_in, resume_id).json()

    matches = signed_in.get("/matches").json()

    assert [(m["id"], m["score"], m["band"]) for m in matches] == [
        (running["id"], None, None),
        (done["id"], 83, "good"),
    ]


@pytest.mark.parametrize("url", ["/jobs", "/matches"])
def test_lists_do_not_read_the_long_texts(
    signed_in: TestClient, db: Session, resume_id: str, url: str
) -> None:
    analyzed(signed_in, db, resume_id)
    db.expunge_all()
    statements: list[str] = []

    def record(connection, cursor, statement, *args) -> None:
        statements.append(statement)

    connection = db.connection()
    event.listen(connection, "before_cursor_execute", record)
    response = signed_in.get(url)
    event.remove(connection, "before_cursor_execute", record)

    assert len(response.json()) == 1
    sql = "\n".join(statements)
    assert "job_opportunities.title" in sql
    long_columns = ["resume_content", "description", "source_quote", "reason", "evidence"]
    assert [column for column in long_columns if column in sql] == []


@pytest.mark.parametrize("owner", ["jobs", "resumes"])
def test_deleting_removes_the_analyses_and_their_model_calls(
    signed_in: TestClient, db: Session, resume_id: str, owner: str
) -> None:
    match = analyzed(signed_in, db, resume_id)
    target = match["job_id"] if owner == "jobs" else resume_id

    assert signed_in.delete(f"/{owner}/{target}").status_code == 204

    db.expire_all()
    assert [count(db, model) for model in (JobMatch, AgentExecution, AgentCall)] == [0, 0, 0]


@pytest.mark.parametrize("owner", ["jobs", "resumes"])
def test_cannot_delete_during_an_analysis(
    signed_in: TestClient, db: Session, resume_id: str, owner: str
) -> None:
    match = create(signed_in, resume_id).json()
    target = match["job_id"] if owner == "jobs" else resume_id

    response = signed_in.delete(f"/{owner}/{target}")

    assert (response.status_code, code(response)) == (409, "execution_in_progress")
    assert count(db, JobMatch) == 1


def test_someone_else_gets_404_everywhere(
    signed_in: TestClient, db: Session, resume_id: str
) -> None:
    match = analyzed(signed_in, db, resume_id)
    one, job = f"/matches/{match['id']}", f"/jobs/{match['job_id']}"
    item_url = f"{one}/items/{match['items'][1]['id']}/answer"
    requirement_url = f"{job}/requirements/{match['items'][0]['requirement_id']}"
    other = {"name": "Bia", "email": "bia@example.com", "password": "senha-segura"}
    signed_in.post("/auth/logout")
    signed_in.post("/auth/register", json=other)

    responses = [
        signed_in.get(one),
        signed_in.post(f"{one}/retries"),
        signed_in.put(item_url, json={"answer": "does_not_have"}),
        signed_in.get(job),
        signed_in.patch(job, json={"title": "x"}),
        signed_in.patch(requirement_url, json={"removed": True}),
        signed_in.delete(job),
        create(signed_in, resume_id),
    ]

    assert [response.status_code for response in responses] == [404] * len(responses)
    assert signed_in.get("/matches").json() == []
    assert signed_in.get("/jobs").json() == []
    assert signed_in.get("/matches", params={"job_id": match["job_id"]}).json() == []
    assert count(db, JobOpportunity) == 1
