import json
from pathlib import Path

from fastapi.testclient import TestClient
from sqlmodel import Session, select

from app.modules.auth.models import User
from app.modules.jobs.models import JobOpportunity
from app.modules.matching.models import JobMatch
from app.modules.resumes.models import Resume
from app.shared.clock import utc_now

STORED_RESUME = Path(__file__).parent / "fixtures" / "stored_resume.json"


def test_resume_saved_in_an_earlier_format_still_opens(signed_in: TestClient, db: Session) -> None:
    """The file is a copy of what is already in the database. If this fails, give the new field
    a default value. Only edit the file along with a migration that fills in the saved rows."""
    stored = json.loads(STORED_RESUME.read_text(encoding="utf-8"))
    user = db.exec(select(User)).one()
    resume = Resume(
        user_id=user.id,
        title="CV",
        file_key="resumes/1.pdf",
        file_type="pdf",
        extraction=stored,
        confirmed_content=stored,
        confirmed_at=utc_now(),
    )
    job = JobOpportunity(user_id=user.id, description="Vaga de desenvolvedora")
    db.add_all([resume, job])
    db.flush()
    match = JobMatch(
        job_id=job.id,
        resume_id=resume.id,
        resume_content=stored,
        resume_confirmed_at=resume.confirmed_at,
    )
    db.add(match)
    db.commit()

    opened = signed_in.get(f"/resumes/{resume.id}")
    ats = signed_in.get(f"/resumes/{resume.id}/ats")
    analysis = signed_in.get(f"/matches/{match.id}")

    assert [opened.status_code, ats.status_code, analysis.status_code] == [200, 200, 200]
    assert opened.json()["confirmed_content"]["experiences"][0]["company"] == "Empresa Exemplo"
