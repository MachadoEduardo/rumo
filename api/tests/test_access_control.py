"""Who can reach what: every route asks for a session, and nobody touches another person's data
by sending its id along with their own."""

import re
from uuid import uuid4

import pytest
from fastapi.routing import iter_route_contexts
from fastapi.testclient import TestClient
from sqlmodel import Session

from app.core.config import get_settings
from app.main import app
from app.modules.executions.models import AgentExecution
from app.modules.jobs.models import JobOpportunity
from app.modules.matching.models import JobMatch
from tests.test_match_lifecycle import confirmed_resume
from tests.test_match_routes import analyzed, code, count, create

ANA = {"email": "ana@example.com", "password": "senha-segura"}
BIA = {"name": "Bia", "email": "bia@example.com", "password": "senha-segura"}

# A route only enters this list when it is meant to answer whoever is not signed in.
PUBLIC_ROUTES = {
    ("GET", "/health"),
    ("POST", "/auth/register"),
    ("POST", "/auth/login"),
    ("POST", "/auth/logout"),
    ("POST", "/demo"),
    # FastAPI's own pages about the API.
    ("GET", "/openapi.json"),
    ("HEAD", "/openapi.json"),
    ("GET", "/docs"),
    ("HEAD", "/docs"),
    ("GET", "/docs/oauth2-redirect"),
    ("HEAD", "/docs/oauth2-redirect"),
    ("GET", "/redoc"),
    ("HEAD", "/redoc"),
}


def registered_routes() -> set[tuple[str, str]]:
    routes = set()
    for route in iter_route_contexts(app.routes):
        assert route.methods, f"{route.path} has no HTTP method: this check cannot call it"
        for method in route.methods:
            routes.add((method, route.path))
    return routes


def test_every_route_but_the_public_ones_requires_a_session(api: TestClient) -> None:
    routes = registered_routes()
    # Without these, a search that found no route would pass.
    assert routes >= PUBLIC_ROUTES
    assert {("GET", "/auth/me"), ("POST", "/matches")} <= routes

    not_refused = []
    for method, path in sorted(routes - PUBLIC_ROUTES):
        response = api.request(method, re.sub(r"\{[^}]+\}", str(uuid4()), path))
        if response.status_code != 401 or code(response) != "not_authenticated":
            not_refused.append((method, path, response.status_code))

    assert not_refused == []


@pytest.fixture
def two_analyses(signed_in: TestClient, db: Session) -> tuple[dict, dict]:
    """One of Ana and one of Bia, who is the person signed in at the end."""
    of_ana = analyzed(signed_in, db, confirmed_resume(signed_in, db))
    signed_in.post("/auth/register", json=BIA)
    of_bia = analyzed(signed_in, db, confirmed_resume(signed_in, db))
    return of_ana, of_bia


def test_own_analysis_does_not_open_the_item_of_another_person(
    signed_in: TestClient, two_analyses: tuple[dict, dict]
) -> None:
    of_ana, of_bia = two_analyses
    gap_of_ana = of_ana["items"][1]

    response = signed_in.put(
        f"/matches/{of_bia['id']}/items/{gap_of_ana['id']}/answer",
        json={"answer": "does_not_have"},
    )

    assert (response.status_code, code(response)) == (404, "match_item_not_found")
    signed_in.post("/auth/login", json=ANA)
    assert signed_in.get(f"/matches/{of_ana['id']}").json()["items"][1]["gap_answer"] is None


def test_own_job_does_not_open_the_requirement_of_another_person(
    signed_in: TestClient, two_analyses: tuple[dict, dict]
) -> None:
    of_ana, of_bia = two_analyses
    requirement_of_ana = of_ana["items"][1]["requirement_id"]

    response = signed_in.patch(
        f"/jobs/{of_bia['job_id']}/requirements/{requirement_of_ana}",
        json={"removed": True, "type": "required"},
    )

    assert (response.status_code, code(response)) == (404, "requirement_not_found")
    signed_in.post("/auth/login", json=ANA)
    untouched = signed_in.get(f"/jobs/{of_ana['job_id']}").json()["requirements"][1]
    assert (untouched["is_removed"], untouched["type"]) == (False, "preferred")


def test_own_resume_cannot_be_analyzed_against_the_job_of_another_person(
    signed_in: TestClient, db: Session, two_analyses: tuple[dict, dict]
) -> None:
    of_ana, of_bia = two_analyses

    response = create(signed_in, of_bia["resume_id"], job_id=of_ana["job_id"])

    assert (response.status_code, code(response)) == (404, "job_not_found")
    # The two analyses and the two resume imports that were already there.
    saved = [count(db, model) for model in (JobOpportunity, JobMatch, AgentExecution)]
    assert saved == [2, 2, 4]


def test_session_cookie_is_secure_when_configured(
    api: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(get_settings(), "session_cookie_secure", True)

    response = api.post("/auth/register", json=BIA)

    attributes = response.headers["set-cookie"].lower().split("; ")
    assert "secure" in attributes
