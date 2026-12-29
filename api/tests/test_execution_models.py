import pytest
from sqlalchemy.exc import IntegrityError
from sqlmodel import Session

from app.core.security import hash_password
from app.modules.auth.models import User
from app.modules.executions.models import (
    AgentExecution,
    AgentExecutionAttempt,
    ExecutionStatus,
)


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
