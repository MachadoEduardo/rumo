from datetime import timedelta

import pytest
from sqlalchemy.exc import IntegrityError
from sqlmodel import Session, select

from app.core.security import hash_password
from app.modules.auth.models import User
from app.modules.executions.models import (
    AgentExecution,
    AgentExecutionAttempt,
    AgentExecutionStep,
    ExecutionStatus,
)
from app.shared.clock import utc_now


def create_user(db: Session, email: str = "ana@example.com") -> User:
    user = User(name="Ana", email=email, password_hash=hash_password("senha-segura"))
    db.add(user)
    db.flush()
    return user


def create_execution(
    db: Session, user: User, status: ExecutionStatus = ExecutionStatus.PENDING
) -> AgentExecution:
    execution = AgentExecution(user_id=user.id, flow_type="demo", status=status)
    db.add(execution)
    db.flush()
    return execution


def assert_rejected(db: Session, row: object) -> None:
    db.add(row)
    with pytest.raises(IntegrityError):
        db.flush()
    db.rollback()


def test_execution_attempt_and_steps_are_stored_in_their_own_tables(db: Session) -> None:
    execution = create_execution(db, create_user(db))
    attempt = AgentExecutionAttempt(execution_id=execution.id, number=1)
    db.add(attempt)
    db.flush()
    db.add_all(
        [
            AgentExecutionStep(attempt_id=attempt.id, position=0, step_key="reading_resume"),
            AgentExecutionStep(attempt_id=attempt.id, position=1, step_key="analyzing_job"),
        ]
    )
    db.flush()

    steps = db.exec(select(AgentExecutionStep).order_by(AgentExecutionStep.position)).all()

    assert [step.step_key for step in steps] == ["reading_resume", "analyzing_job"]
    assert all(step.status == "pending" for step in steps)


def test_database_rejects_an_unknown_status(db: Session) -> None:
    user = create_user(db)

    assert_rejected(db, AgentExecution(user_id=user.id, flow_type="demo", status="paused"))


def test_only_one_active_execution_per_user(db: Session) -> None:
    user = create_user(db)
    create_execution(db, user, ExecutionStatus.RUNNING)

    assert_rejected(db, AgentExecution(user_id=user.id, flow_type="demo"))


def test_finished_executions_do_not_block_a_new_one(db: Session) -> None:
    user = create_user(db)
    create_execution(db, user, ExecutionStatus.SUCCEEDED)
    create_execution(db, user, ExecutionStatus.FAILED)

    create_execution(db, user, ExecutionStatus.PENDING)


def test_different_users_can_each_have_an_active_execution(db: Session) -> None:
    create_execution(db, create_user(db, "ana@example.com"))

    create_execution(db, create_user(db, "bia@example.com"))


def test_attempt_numbers_are_unique_within_an_execution(db: Session) -> None:
    execution = create_execution(db, create_user(db))
    db.add(AgentExecutionAttempt(execution_id=execution.id, number=1))
    db.flush()

    assert_rejected(db, AgentExecutionAttempt(execution_id=execution.id, number=1))


def test_a_step_cannot_finish_before_it_started(db: Session) -> None:
    execution = create_execution(db, create_user(db))
    attempt = AgentExecutionAttempt(execution_id=execution.id, number=1)
    db.add(attempt)
    db.flush()
    now = utc_now()

    assert_rejected(
        db,
        AgentExecutionStep(
            attempt_id=attempt.id,
            position=0,
            step_key="reading_resume",
            started_at=now,
            finished_at=now - timedelta(seconds=1),
        ),
    )


def test_deleting_an_execution_removes_its_attempts_and_steps(db: Session) -> None:
    execution = create_execution(db, create_user(db))
    attempt = AgentExecutionAttempt(execution_id=execution.id, number=1)
    db.add(attempt)
    db.flush()
    db.add(AgentExecutionStep(attempt_id=attempt.id, position=0, step_key="reading_resume"))
    db.flush()

    db.delete(execution)
    db.flush()
    db.expunge_all()

    assert db.exec(select(AgentExecutionAttempt)).all() == []
    assert db.exec(select(AgentExecutionStep)).all() == []
