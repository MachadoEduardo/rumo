import uuid

import pytest
from sqlalchemy.exc import IntegrityError
from sqlmodel import Session, SQLModel

from app.modules.auth.models import User
from app.modules.executions.models import AgentExecution
from app.modules.jobs.models import JobOpportunity, JobRequirement
from app.modules.matching.models import JobMatch, JobMatchItem
from app.modules.resumes.models import Resume
from app.shared.clock import utc_now


def save[Row: SQLModel](db: Session, row: Row) -> Row:
    db.add(row)
    db.flush()
    return row


def new_requirement(job_id: uuid.UUID, **changes: object) -> JobRequirement:
    fields = {
        "position": 0,
        "text": "Python",
        "source_quote": "experiência com Python",
        "type": "required",
        "category": "technical",
    }
    return JobRequirement(job_id=job_id, **(fields | changes))


@pytest.fixture
def user(db: Session) -> User:
    return save(db, User(name="Ana", email="ana@example.com", password_hash="unused"))


@pytest.fixture
def job(db: Session, user: User) -> JobOpportunity:
    return save(db, JobOpportunity(user_id=user.id, description="Vaga de exemplo"))


@pytest.fixture
def requirement(db: Session, job: JobOpportunity) -> JobRequirement:
    return save(db, new_requirement(job.id))


@pytest.fixture
def resume(db: Session, user: User) -> Resume:
    resume = Resume(user_id=user.id, title="Currículo", file_key="resumes/1.pdf", file_type="pdf")
    return save(db, resume)


@pytest.fixture
def execution(db: Session, user: User) -> AgentExecution:
    return save(db, AgentExecution(user_id=user.id, flow_type="match.analyze"))


@pytest.fixture
def match(db: Session, job: JobOpportunity, resume: Resume, execution: AgentExecution) -> JobMatch:
    match = JobMatch(
        job_id=job.id,
        resume_id=resume.id,
        execution_id=execution.id,
        resume_content={"skills": []},
        resume_confirmed_at=utc_now(),
    )
    return save(db, match)


def new_item(match: JobMatch, requirement: JobRequirement, **changes: object) -> JobMatchItem:
    fields = {"classification": "missing"}
    return JobMatchItem(match_id=match.id, requirement_id=requirement.id, **(fields | changes))


@pytest.mark.parametrize(
    "invalid",
    [
        {"type": "optional"},
        {"category": "salary"},
        {"min_experience_months": 0},
        {"uncertain_reason": "other"},
    ],
)
def test_database_rejects_an_invalid_requirement(
    db: Session, job: JobOpportunity, invalid: dict[str, object]
) -> None:
    with pytest.raises(IntegrityError):
        save(db, new_requirement(job.id, **invalid))


def test_two_requirements_of_a_job_cannot_share_a_position(
    db: Session, job: JobOpportunity, requirement: JobRequirement
) -> None:
    with pytest.raises(IntegrityError):
        save(db, new_requirement(job.id, position=requirement.position))


@pytest.mark.parametrize(
    "invalid",
    [{"classification": "maybe"}, {"uncertain_reason": "other"}, {"gap_answer": "yes"}],
)
def test_database_rejects_an_invalid_item(
    db: Session, match: JobMatch, requirement: JobRequirement, invalid: dict[str, object]
) -> None:
    with pytest.raises(IntegrityError):
        save(db, new_item(match, requirement, **invalid))


def test_a_match_has_one_item_per_requirement(
    db: Session, match: JobMatch, requirement: JobRequirement
) -> None:
    save(db, new_item(match, requirement))

    with pytest.raises(IntegrityError):
        save(db, new_item(match, requirement))


@pytest.mark.parametrize("owner", ["job", "resume", "user"])
def test_removing_an_owner_removes_the_match_and_its_items(
    db: Session,
    request: pytest.FixtureRequest,
    match: JobMatch,
    requirement: JobRequirement,
    owner: str,
) -> None:
    item = save(db, new_item(match, requirement))
    match_id, item_id = match.id, item.id

    db.delete(request.getfixturevalue(owner))
    db.flush()
    db.expire_all()

    assert db.get(JobMatch, match_id) is None
    assert db.get(JobMatchItem, item_id) is None


def test_match_survives_the_removal_of_its_execution(
    db: Session, match: JobMatch, execution: AgentExecution
) -> None:
    db.delete(execution)
    db.flush()
    db.refresh(match)

    assert match.execution_id is None
