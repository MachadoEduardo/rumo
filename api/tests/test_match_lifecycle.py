"""What happens to an analysis after it was asked for: the resume changes, or the queue is down."""

import json
import uuid

from fastapi.testclient import TestClient
from sqlmodel import Session

from app.integrations.llm.llm_client import LlmUnavailableError
from app.main import app
from app.modules.executions.dependencies import get_job_queue
from app.modules.executions.models import AgentExecution
from app.modules.executions.processing import process_execution
from tests.llm_fakes import FakeLlmClient
from tests.resume_helpers import BrokenQueue, run_import, upload
from tests.test_match_flow import ANALYSIS, ASSESSMENT, RESUME
from tests.test_match_routes import analyzed, code, count, create, run


def confirmed_resume(api: TestClient, db: Session) -> str:
    resume_id = upload(api).json()["id"]
    run_import(db, json.dumps(RESUME))
    assert api.put(f"/resumes/{resume_id}/confirmed-content", json=RESUME).status_code == 200
    return resume_id


def test_result_warns_that_the_resume_changed_and_keeps_what_it_analyzed(
    signed_in: TestClient, db: Session
) -> None:
    resume_id = confirmed_resume(signed_in, db)
    before = analyzed(signed_in, db, resume_id)
    changed = RESUME | {"experiences": []}

    signed_in.put(f"/resumes/{resume_id}/confirmed-content", json=changed)
    after = signed_in.get(f"/matches/{before['id']}").json()

    assert (before["has_resume_changed"], after["has_resume_changed"]) == (False, True)
    assert (after["score"], after["items"]) == (before["score"], before["items"])


def test_analysis_can_be_retried_after_the_queue_was_down(
    signed_in: TestClient, db: Session
) -> None:
    match = create(signed_in, confirmed_resume(signed_in, db)).json()
    for _ in range(3):
        process_execution(
            db, uuid.UUID(match["execution"]["id"]), FakeLlmClient(error=LlmUnavailableError())
        )
    url = f"/matches/{match['id']}"
    working_queue = app.dependency_overrides[get_job_queue]
    app.dependency_overrides[get_job_queue] = BrokenQueue

    refused = signed_in.post(f"{url}/retries")

    assert (refused.status_code, code(refused)) == (503, "queue_unavailable")
    assert signed_in.get(url).json()["status"] == "failed"

    app.dependency_overrides[get_job_queue] = working_queue
    retried = signed_in.post(f"{url}/retries")

    assert retried.status_code == 201
    run(db, retried.json(), ANALYSIS, ASSESSMENT)
    done = signed_in.get(url).json()
    assert (done["status"], done["score"]) == ("done", 83)
    # The resume import and one analysis: the attempts that did not work left nothing behind.
    assert count(db, AgentExecution) == 2
