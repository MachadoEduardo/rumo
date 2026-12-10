from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.modules.health.service import DependencyChecks, get_dependency_checks


def succeed() -> None:
    return None


def fail() -> None:
    raise ConnectionError("service is down")


@pytest.fixture
def client() -> Iterator[TestClient]:
    yield TestClient(app)
    app.dependency_overrides.clear()


def use_checks(checks: DependencyChecks) -> None:
    app.dependency_overrides[get_dependency_checks] = lambda: checks


def test_health_reports_ok_when_all_dependencies_respond(client: TestClient) -> None:
    use_checks(DependencyChecks(database=succeed, redis=succeed, storage=succeed))

    response = client.get("/health")

    assert response.status_code == 200
    assert response.json() == {
        "status": "ok",
        "database": "ok",
        "redis": "ok",
        "storage": "ok",
    }


def test_health_reports_degraded_when_a_dependency_fails(client: TestClient) -> None:
    use_checks(DependencyChecks(database=succeed, redis=fail, storage=succeed))

    response = client.get("/health")

    assert response.status_code == 503
    assert response.json()["status"] == "degraded"
    assert response.json()["redis"] == "unavailable"
    assert response.json()["database"] == "ok"
