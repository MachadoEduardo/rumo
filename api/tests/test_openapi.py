import json

from app.export_openapi import OPENAPI_FILE
from app.main import app


def test_versioned_schema_is_up_to_date() -> None:
    """Fails when a route or a schema changes without `uv run python -m app.export_openapi`."""
    assert json.loads(OPENAPI_FILE.read_text(encoding="utf-8")) == app.openapi()


def test_schema_describes_the_evidence_of_a_skill() -> None:
    skill = app.openapi()["components"]["schemas"]["Skill-Output"]

    assert skill["properties"]["evidence"]["enum"] == [
        "explicitly_listed",
        "experience",
        "project",
        "education",
    ]
    assert "evidence" in skill["required"]
