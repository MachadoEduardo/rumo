import pytest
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


def test_deleting_a_user_deletes_their_resumes(db: Session, user: User) -> None:
    resume = new_resume(user)
    save(db, resume)
    resume_id = resume.id

    db.delete(user)
    db.flush()
    db.expunge_all()

    assert db.get(Resume, resume_id) is None
