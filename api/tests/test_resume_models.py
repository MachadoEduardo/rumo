import pytest
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError
from sqlmodel import Session

from app.modules.auth.models import User
from app.modules.executions.models import AgentExecution
from app.modules.resumes.models import Resume
from app.shared.clock import utc_now


@pytest.fixture
def user(db: Session) -> User:
    user = User(name="Ana", email="ana@example.com", password_hash="unused")
    db.add(user)
    db.flush()
    return user


def new_resume(user: User, **changes: object) -> Resume:
    fields = {"title": "Currículo Ana", "file_key": "resumes/ana/1.pdf", "file_type": "pdf"}
    return Resume(user_id=user.id, **(fields | changes))


def save(db: Session, row: Resume | AgentExecution) -> None:
    db.add(row)
    db.flush()


def test_documents_start_as_null_and_come_back_as_stored(db: Session, user: User) -> None:
    resume = new_resume(user)
    save(db, resume)
    not_imported = text("SELECT count(*) FROM resumes WHERE extraction IS NULL")
    assert db.connection().execute(not_imported).scalar_one() == 1

    resume.extraction = {"skills": [{"name": "Python"}], "summary": None}
    save(db, resume)
    db.refresh(resume)

    assert resume.extraction == {"skills": [{"name": "Python"}], "summary": None}


@pytest.mark.parametrize(
    "invalid",
    [
        {"file_type": "exe"},
        {"confirmed_content": {"skills": []}},
        {"confirmed_at": utc_now()},
    ],
    ids=["unknown file type", "confirmed without a date", "date without content"],
)
def test_database_rejects_an_inconsistent_resume(
    db: Session, user: User, invalid: dict[str, object]
) -> None:
    with pytest.raises(IntegrityError):
        save(db, new_resume(user, **invalid))


def test_resume_survives_the_removal_of_its_import(db: Session, user: User) -> None:
    execution = AgentExecution(user_id=user.id, flow_type="resume.import")
    save(db, execution)
    resume = new_resume(user, import_execution_id=execution.id)
    save(db, resume)

    db.delete(execution)
    db.flush()
    db.refresh(resume)

    assert resume.import_execution_id is None


def test_deleting_a_user_deletes_their_resumes(db: Session, user: User) -> None:
    resume = new_resume(user)
    save(db, resume)
    resume_id = resume.id

    db.delete(user)
    db.flush()
    db.expunge_all()

    assert db.get(Resume, resume_id) is None
