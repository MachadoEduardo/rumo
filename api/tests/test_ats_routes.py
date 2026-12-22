from io import BytesIO
from typing import Any
from urllib.parse import unquote
from uuid import uuid4

import pytest
from docx import Document
from fastapi.testclient import TestClient
from pypdf import PdfReader
from sqlmodel import Session

from app.integrations.storage.build import get_file_storage
from app.main import app
from tests.resume_helpers import run_import, upload
from tests.storage_fakes import UnavailableFileStorage
from tests.test_resume_routes import EXTRACTED, confirm, error_code, import_resume


def test_preview_uses_the_latest_confirmed_content(signed_in: TestClient, db: Session) -> None:
    resume_id = import_resume(signed_in, db)
    confirm(signed_in, resume_id, EXTRACTED.model_dump())
    confirm(signed_in, resume_id, EXTRACTED.model_dump() | {"summary": "Resumo corrigido."})

    response = signed_in.get(f"/resumes/{resume_id}/ats")

    assert response.status_code == 200
    body = response.json()
    assert (body["name"], body["missing_contact"]) == ("Ana", ["phone", "email"])
    assert body["sections"][0] == {
        "title": "Resumo Profissional",
        "entries": [
            {
                "title": None,
                "subtitle": None,
                "period": None,
                "bullets": [],
                "paragraphs": ["Resumo corrigido."],
            }
        ],
    }


def confirmed_with_name(api: TestClient, db: Session, name: str | None) -> str:
    resume_id = import_resume(api, db)
    content = EXTRACTED.model_dump()
    content["personal_information"]["name"] = name
    assert confirm(api, resume_id, content).status_code == 200
    return resume_id


def file_name_of(response: Any) -> str:
    return unquote(response.headers["content-disposition"].split("filename*=UTF-8''")[1])


def test_docx_download_has_the_confirmed_content(signed_in: TestClient, db: Session) -> None:
    resume_id = confirmed_with_name(signed_in, db, "João Conceição")

    response = signed_in.get(f"/resumes/{resume_id}/ats/file?format=docx")

    assert response.status_code == 200
    assert response.headers["content-type"] == (
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    )
    assert response.headers["cache-control"] == "no-store"
    assert response.headers["content-disposition"].startswith("attachment; ")
    assert file_name_of(response) == "Curriculo - João Conceição.docx"
    assert Document(BytesIO(response.content)).paragraphs[0].text == "João Conceição"


def test_pdf_download_has_the_confirmed_content(signed_in: TestClient, db: Session) -> None:
    resume_id = confirmed_with_name(signed_in, db, "João Conceição")

    response = signed_in.get(f"/resumes/{resume_id}/ats/file?format=pdf")

    assert response.status_code == 200
    assert response.headers["content-type"] == "application/pdf"
    assert response.headers["cache-control"] == "no-store"
    assert file_name_of(response) == "Curriculo - João Conceição.pdf"
    text = PdfReader(BytesIO(response.content)).pages[0].extract_text()
    assert text.splitlines()[0].strip() == "João Conceição"


@pytest.mark.parametrize(
    ("name", "file_name"),
    [
        (None, "Curriculo - cv.docx"),
        ("  ", "Curriculo - cv.docx"),
        ('Ana/Souza: "Dev" <b>?*|\\', "Curriculo - AnaSouza Dev b.docx"),
        ("Ana\r\nSouza", "Curriculo - Ana Souza.docx"),
    ],
)
def test_file_name(signed_in: TestClient, db: Session, name: str | None, file_name: str) -> None:
    resume_id = confirmed_with_name(signed_in, db, name)

    response = signed_in.get(f"/resumes/{resume_id}/ats/file?format=docx")

    assert file_name_of(response) == file_name


def test_file_name_without_any_allowed_character(signed_in: TestClient, db: Session) -> None:
    resume_id = upload(signed_in, file_name="???.pdf").json()["id"]
    run_import(db, EXTRACTED.model_dump_json())
    content = EXTRACTED.model_dump()
    content["personal_information"]["name"] = "???"
    confirm(signed_in, resume_id, content)

    response = signed_in.get(f"/resumes/{resume_id}/ats/file?format=docx")

    assert file_name_of(response) == "Curriculo - Currículo.docx"


def test_unknown_format_answers_422(signed_in: TestClient, db: Session) -> None:
    resume_id = confirmed_with_name(signed_in, db, "Ana")

    assert signed_in.get(f"/resumes/{resume_id}/ats/file?format=exe").status_code == 422


def test_formatting_of_a_docx_tells_what_was_found(signed_in: TestClient) -> None:
    resume_id = upload(signed_in, "word.docx", "cv.docx").json()["id"]

    response = signed_in.get(f"/resumes/{resume_id}/formatting")

    assert (response.status_code, response.json()) == (200, {"issues": ["tables"]})


def test_formatting_of_a_pdf_is_not_checked(signed_in: TestClient) -> None:
    resume_id = upload(signed_in, "two_columns.pdf").json()["id"]

    response = signed_in.get(f"/resumes/{resume_id}/formatting")

    assert (response.status_code, response.json()) == (200, {"issues": []})


def test_without_the_storage_only_the_formatting_fails(signed_in: TestClient, db: Session) -> None:
    resume_id = upload(signed_in, "word.docx", "cv.docx").json()["id"]
    run_import(db, EXTRACTED.model_dump_json())
    confirm(signed_in, resume_id, EXTRACTED.model_dump())
    app.dependency_overrides[get_file_storage] = UnavailableFileStorage

    formatting = signed_in.get(f"/resumes/{resume_id}/formatting")

    assert (formatting.status_code, error_code(formatting)) == (503, "storage_unavailable")
    assert formatting.json()["detail"]["message"].startswith("Não deu para buscar o arquivo agora.")
    assert signed_in.get(f"/resumes/{resume_id}/ats").status_code == 200
    assert signed_in.get(f"/resumes/{resume_id}/ats/file?format=docx").status_code == 200


CONFIRMED_ONLY_ROUTES = ["ats", "ats/file?format=docx", "ats/file?format=pdf"]
on_every_route = pytest.mark.parametrize("route", [*CONFIRMED_ONLY_ROUTES, "formatting"])


@pytest.mark.parametrize("route", CONFIRMED_ONLY_ROUTES)
def test_resume_not_confirmed_answers_409(signed_in: TestClient, db: Session, route: str) -> None:
    resume_id = import_resume(signed_in, db)

    response = signed_in.get(f"/resumes/{resume_id}/{route}")

    assert (response.status_code, error_code(response)) == (409, "resume_not_confirmed")
    assert response.json()["detail"]["message"] == (
        "Confirme os dados do currículo antes de baixar em formato ATS."
    )


@on_every_route
def test_resume_of_another_person_answers_404(
    signed_in: TestClient, db: Session, route: str
) -> None:
    resume_id = import_resume(signed_in, db)
    confirm(signed_in, resume_id, EXTRACTED.model_dump())
    signed_in.post("/auth/logout")
    other = {"name": "Bia", "email": "bia@example.com", "password": "senha-segura"}
    assert signed_in.post("/auth/register", json=other).status_code == 201

    of_another = signed_in.get(f"/resumes/{resume_id}/{route}")
    missing = signed_in.get(f"/resumes/{uuid4()}/{route}")

    assert (of_another.status_code, error_code(of_another)) == (404, "resume_not_found")
    assert of_another.json() == missing.json()


@on_every_route
def test_without_a_session_answers_401(api: TestClient, route: str) -> None:
    assert api.get(f"/resumes/{uuid4()}/{route}").status_code == 401
