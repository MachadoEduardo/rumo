from typing import Any
from urllib.parse import unquote
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from sqlmodel import Session, select

from app.integrations.storage.build import get_file_storage
from app.main import app
from app.modules.executions.dependencies import get_job_queue
from app.modules.executions.models import AgentCall, AgentExecution
from app.modules.resumes.models import Resume
from tests.resume_helpers import BrokenQueue, run_import, upload
from tests.storage_fakes import InMemoryFileStorage, UnavailableFileStorage
from tests.test_extraction_checks import job, parsed_resume, project, skill
from tests.test_resume_documents import sample

EXTRACTED = parsed_resume(
    experiences=[job("2022-03", "2021-12") | {"description": ["Criei telas em React."]}],
    projects=[project()],
    skills=[skill("React"), skill("Docker")],
)


def import_resume(api: TestClient, db: Session, answer: str | None = None) -> str:
    resume_id = upload(api).json()["id"]
    run_import(db, answer or EXTRACTED.model_dump_json())
    return resume_id


def import_scanned(api: TestClient, db: Session) -> str:
    resume_id = upload(api, "scanned.pdf").json()["id"]
    run_import(db)
    return resume_id


def error_code(response: Any) -> str:
    return response.json()["detail"]["code"]


def confirm(api: TestClient, resume_id: str, content: dict[str, Any]) -> Any:
    return api.put(f"/resumes/{resume_id}/confirmed-content", json=content)


# Reading


def test_list_shows_the_newest_first_with_each_status(signed_in: TestClient, db: Session) -> None:
    assert signed_in.get("/resumes").json() == []
    confirmed = import_resume(signed_in, db)
    confirm(signed_in, confirmed, EXTRACTED.model_dump())
    ready = import_resume(signed_in, db)
    failed = import_scanned(signed_in, db)
    importing = upload(signed_in).json()["id"]

    resumes = signed_in.get("/resumes").json()

    assert [(resume["id"], resume["status"]) for resume in resumes] == [
        (importing, "importing"),
        (failed, "import_failed"),
        (ready, "ready_for_review"),
        (confirmed, "confirmed"),
    ]
    assert set(resumes[0]) == {
        "id",
        "title",
        "file_type",
        "created_at",
        "status",
        "match_count",
        "confirmed_at",
    }


def test_detail_shows_the_import_and_then_the_extraction(
    signed_in: TestClient, db: Session
) -> None:
    resume_id = upload(signed_in).json()["id"]
    importing = signed_in.get(f"/resumes/{resume_id}").json()
    run_import(db, EXTRACTED.model_dump_json())

    imported = signed_in.get(f"/resumes/{resume_id}").json()

    assert (importing["status"], importing["extraction"]) == ("importing", None)
    assert importing["execution"]["status"] == "pending"
    assert (imported["status"], imported["confirmed_content"]) == ("ready_for_review", None)
    assert [s["evidence"] for s in imported["extraction"]["skills"]] == ["experience", "project"]
    assert imported["extraction"]["extraction_warnings"][0]["field"] == "experiences.0.end_date"


# Reviewing


def test_confirming_recalculates_the_evidence_and_keeps_the_extraction(
    signed_in: TestClient, db: Session
) -> None:
    resume_id = import_resume(signed_in, db)
    extraction = signed_in.get(f"/resumes/{resume_id}").json()["extraction"]
    without_projects = extraction | {"projects": []}

    response = confirm(signed_in, resume_id, without_projects)

    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "confirmed"
    assert body["confirmed_at"] is not None
    assert [s["evidence"] for s in body["confirmed_content"]["skills"]] == [
        "experience",
        "explicitly_listed",
    ]
    assert body["confirmed_content"]["extraction_warnings"] == []
    assert body["extraction"] == extraction


def test_confirming_again_replaces_the_content(signed_in: TestClient, db: Session) -> None:
    resume_id = import_resume(signed_in, db)
    confirm(signed_in, resume_id, EXTRACTED.model_dump())

    confirm(signed_in, resume_id, parsed_resume().model_dump())

    content = signed_in.get(f"/resumes/{resume_id}").json()["confirmed_content"]
    assert (content["experiences"], content["skills"]) == ([], [])


@pytest.mark.parametrize(
    "content",
    [
        EXTRACTED.model_dump() | {"experiences": [job("03/2022", None)]},
        parsed_resume(links=["javascript:alert(1)"]).model_dump(),
        parsed_resume(projects=[project("ftp://example.com")]).model_dump(),
        {"skills": []},
    ],
    ids=["date format", "unsafe link", "unsafe project link", "missing sections"],
)
def test_content_outside_the_contract_is_refused(
    signed_in: TestClient, db: Session, content: dict[str, Any]
) -> None:
    resume_id = import_resume(signed_in, db)

    assert confirm(signed_in, resume_id, content).status_code == 422
    assert signed_in.get(f"/resumes/{resume_id}").json()["status"] == "ready_for_review"


def test_content_cannot_be_confirmed_before_the_import_ends(signed_in: TestClient) -> None:
    resume_id = upload(signed_in).json()["id"]

    response = confirm(signed_in, resume_id, EXTRACTED.model_dump())

    assert (response.status_code, error_code(response)) == (409, "resume_not_imported")


# Importing again


def test_failed_import_can_start_again(signed_in: TestClient, db: Session) -> None:
    resume_id = import_scanned(signed_in, db)
    failed_id = signed_in.get(f"/resumes/{resume_id}").json()["execution"]["id"]

    response = signed_in.post(f"/resumes/{resume_id}/imports")

    assert response.status_code == 201
    assert response.json()["status"] == "importing"
    assert response.json()["execution"]["id"] != failed_id
    assert len(db.exec(select(AgentExecution)).all()) == 1
    again = signed_in.post(f"/resumes/{resume_id}/imports")
    assert (again.status_code, error_code(again)) == (409, "execution_in_progress")


def test_import_that_worked_cannot_start_again(signed_in: TestClient, db: Session) -> None:
    resume_id = import_resume(signed_in, db)

    response = signed_in.post(f"/resumes/{resume_id}/imports")

    assert (response.status_code, error_code(response)) == (409, "resume_already_imported")


def test_queue_failure_still_lets_the_person_try_again(signed_in: TestClient, db: Session) -> None:
    resume_id = import_scanned(signed_in, db)
    working_queue = app.dependency_overrides[get_job_queue]
    app.dependency_overrides[get_job_queue] = BrokenQueue

    response = signed_in.post(f"/resumes/{resume_id}/imports")

    assert (response.status_code, error_code(response)) == (503, "queue_unavailable")
    assert signed_in.get(f"/resumes/{resume_id}").json()["status"] == "import_failed"
    app.dependency_overrides[get_job_queue] = working_queue
    assert signed_in.post(f"/resumes/{resume_id}/imports").status_code == 201


# Downloading the uploaded file


@pytest.mark.parametrize(
    ("sample_name", "uploaded_as", "downloaded_as", "media_type"),
    [
        ("one_column.pdf", "Currículo João.pdf", "Currículo João.pdf", "application/pdf"),
        (
            "word.docx",
            "cv.docx",
            "cv.docx",
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        ),
        ("one_column.pdf", "Ana Dev?.pdf", "Ana Dev.pdf", "application/pdf"),
        ("one_column.pdf", "???.pdf", "Currículo.pdf", "application/pdf"),
    ],
)
def test_uploaded_file_comes_back_unchanged(
    signed_in: TestClient,
    sample_name: str,
    uploaded_as: str,
    downloaded_as: str,
    media_type: str,
) -> None:
    resume_id = upload(signed_in, sample_name, uploaded_as).json()["id"]

    response = signed_in.get(f"/resumes/{resume_id}/file")

    assert response.status_code == 200
    assert response.content == sample(sample_name)
    assert response.headers["content-type"] == media_type
    assert response.headers["cache-control"] == "no-store"
    disposition, name = response.headers["content-disposition"].split("; filename*=UTF-8''")
    assert (disposition, unquote(name)) == ("attachment", downloaded_as)


def test_uploaded_file_can_be_downloaded_after_a_failed_import(
    signed_in: TestClient, db: Session
) -> None:
    resume_id = import_scanned(signed_in, db)

    response = signed_in.get(f"/resumes/{resume_id}/file")

    assert (response.status_code, response.content) == (200, sample("scanned.pdf"))


def test_storage_failure_during_the_download_asks_to_try_again(signed_in: TestClient) -> None:
    resume_id = upload(signed_in).json()["id"]
    app.dependency_overrides[get_file_storage] = UnavailableFileStorage

    response = signed_in.get(f"/resumes/{resume_id}/file")

    assert response.status_code == 503
    assert response.json()["detail"] == {
        "code": "storage_unavailable",
        "message": "Não deu para buscar o arquivo agora. Tente de novo em instantes.",
    }


# Deleting


def test_deleting_leaves_no_copy_of_the_resume(
    signed_in: TestClient, db: Session, storage: InMemoryFileStorage
) -> None:
    resume_id = import_resume(signed_in, db)
    assert len(db.exec(select(AgentCall)).all()) == 1

    response = signed_in.delete(f"/resumes/{resume_id}")

    assert response.status_code == 204
    assert storage.files == {}
    for table in (Resume, AgentExecution, AgentCall):
        assert db.exec(select(table)).all() == []
    assert signed_in.delete(f"/resumes/{resume_id}").status_code == 404


def test_resume_cannot_be_deleted_during_the_import(
    signed_in: TestClient, storage: InMemoryFileStorage
) -> None:
    resume_id = upload(signed_in).json()["id"]

    response = signed_in.delete(f"/resumes/{resume_id}")

    assert (response.status_code, error_code(response)) == (409, "execution_in_progress")
    assert response.json()["detail"]["message"].endswith("para excluir.")
    assert len(storage.files) == 1


# Access


ROUTES = [
    ("GET", "", None),
    ("GET", "/file", None),
    ("PUT", "/confirmed-content", EXTRACTED.model_dump()),
    ("POST", "/imports", None),
    ("DELETE", "", None),
]


@pytest.mark.parametrize(("method", "path", "body"), ROUTES)
def test_resume_of_another_person_looks_missing(
    signed_in: TestClient, db: Session, method: str, path: str, body: dict[str, Any] | None
) -> None:
    resume_id = import_resume(signed_in, db)
    account = {"name": "Bia", "email": "bia@example.com", "password": "senha-segura"}
    signed_in.post("/auth/register", json=account)

    theirs = signed_in.request(method, f"/resumes/{resume_id}{path}", json=body)
    missing = signed_in.request(method, f"/resumes/{uuid4()}{path}", json=body)

    assert (theirs.status_code, error_code(theirs)) == (404, "resume_not_found")
    assert theirs.json() == missing.json()
    assert signed_in.get("/resumes").json() == []
    assert db.exec(select(Resume)).one().confirmed_at is None


@pytest.mark.parametrize(("method", "path", "body"), ROUTES)
def test_routes_require_a_session(
    api: TestClient, method: str, path: str, body: dict[str, Any] | None
) -> None:
    assert api.request(method, f"/resumes/{uuid4()}{path}", json=body).status_code == 401


def test_list_requires_a_session(api: TestClient) -> None:
    assert api.get("/resumes").status_code == 401
