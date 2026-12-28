import uuid

from fastapi.testclient import TestClient
from sqlmodel import Session

from app.core.config import API_DIR, get_settings
from app.integrations.llm.recordings import RecordedLlmClient
from app.modules.executions.processing import process_execution
from tests.resume_helpers import upload

JOB_FILE = API_DIR.parent / "evals" / "matching" / "tech-junior" / "job.txt"


def run_from_recordings(db: Session, started: dict) -> None:
    execution_id = uuid.UUID(started["execution"]["id"])
    llm = RecordedLlmClient(get_settings().llm_recordings_dir)
    process_execution(db, execution_id, lambda _: None, llm)


def test_readme_example_goes_from_the_upload_to_the_score(
    signed_in: TestClient, db: Session
) -> None:
    """Whoever clones the project without a key only has this pair to see an analysis. It fails
    when a prompt, a contract, the model or one of the two files changes without recording again."""
    resume = upload(signed_in, "word.docx", "word.docx").json()
    run_from_recordings(db, resume)
    extraction = signed_in.get(f"/resumes/{resume['id']}").json()["extraction"]
    signed_in.put(f"/resumes/{resume['id']}/confirmed-content", json=extraction)

    job_text = JOB_FILE.read_text(encoding="utf-8")
    match = signed_in.post(
        "/matches", json={"resume_id": resume["id"], "job_description": job_text}
    ).json()
    run_from_recordings(db, match)
    done = signed_in.get(f"/matches/{match['id']}").json()

    assert done["execution"]["error_code"] is None
    # Required (weight 1): 2 met, 2 partial, 2 missing. Preferred (0.5): 1 met, 1 missing.
    # 3.5 of 7; the 2 that a resume cannot show stay out.
    assert (done["status"], done["score"]) == ("done", 50)
    assert len(done["items"]) == 10
    assert all(item["uncertain_reason"] is None for item in done["items"])
