from uuid import uuid4

from fastapi.testclient import TestClient
from sqlmodel import Session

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


def test_resume_not_confirmed_answers_409(signed_in: TestClient, db: Session) -> None:
    resume_id = import_resume(signed_in, db)

    response = signed_in.get(f"/resumes/{resume_id}/ats")

    assert (response.status_code, error_code(response)) == (409, "resume_not_confirmed")
    assert response.json()["detail"]["message"] == (
        "Confirme os dados do currículo antes de baixar em formato ATS."
    )


def test_resume_of_another_person_answers_404(signed_in: TestClient, db: Session) -> None:
    resume_id = import_resume(signed_in, db)
    confirm(signed_in, resume_id, EXTRACTED.model_dump())
    signed_in.post("/auth/logout")
    other = {"name": "Bia", "email": "bia@example.com", "password": "senha-segura"}
    assert signed_in.post("/auth/register", json=other).status_code == 201

    of_another = signed_in.get(f"/resumes/{resume_id}/ats")
    missing = signed_in.get(f"/resumes/{uuid4()}/ats")

    assert (of_another.status_code, error_code(of_another)) == (404, "resume_not_found")
    assert of_another.json() == missing.json()


def test_without_a_session_answers_401(api: TestClient) -> None:
    assert api.get(f"/resumes/{uuid4()}/ats").status_code == 401
