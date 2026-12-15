import pytest
from sqlmodel import Session, col, select

from app.core.config import get_settings
from app.core.security import hash_password
from app.integrations.llm.recordings import RecordedLlmClient
from app.modules.auth.models import User
from app.modules.executions.demo_llm import extract_demo_requirements
from app.modules.executions.models import (
    AgentCall,
    AgentExecution,
    AgentExecutionAttempt,
    AgentExecutionStep,
)
from app.modules.executions.processing import process_execution
from app.modules.executions.service import start_execution
from tests.llm_fakes import DEMO_ANSWER, FakeLlmClient


class Queue:
    def enqueue(self, job: object) -> None:
        return None


@pytest.fixture
def user(db: Session) -> User:
    user = User(name="Ana", email="ana@example.com", password_hash=hash_password("senha-segura"))
    db.add(user)
    db.commit()
    return user


def run_until_finished(db: Session, user: User, flow_type: str) -> AgentExecution:
    execution = start_execution(db, Queue(), user.id, flow_type)
    llm = FakeLlmClient(DEMO_ANSWER)
    while process_execution(db, execution.id, lambda i: None, llm, sleep=lambda s: None).retry_at:
        pass
    return execution


def calls_by_attempt(db: Session) -> list[tuple[int, str]]:
    query = (
        select(AgentExecutionAttempt.number, AgentExecutionStep.step_key)
        .select_from(AgentCall)
        .join(AgentExecutionStep, col(AgentCall.step_id) == col(AgentExecutionStep.id))
        .join(
            AgentExecutionAttempt,
            col(AgentExecutionStep.attempt_id) == col(AgentExecutionAttempt.id),
        )
        .order_by(col(AgentExecutionAttempt.number))
    )
    return [(number, step_key) for number, step_key in db.exec(query)]


def test_successful_demo_makes_one_call_while_analyzing_the_job(db: Session, user: User) -> None:
    run_until_finished(db, user, "demo.success")

    assert calls_by_attempt(db) == [(1, "analyzing_job")]


def test_demo_failing_once_makes_one_call_per_attempt(db: Session, user: User) -> None:
    run_until_finished(db, user, "demo.fail_once")

    assert calls_by_attempt(db) == [(1, "analyzing_job"), (2, "analyzing_job")]


def test_versioned_recording_answers_the_current_demo_prompt() -> None:
    """Fails when the prompt, the contract or the model changes without recording again."""
    settings = get_settings()
    llm = RecordedLlmClient(settings.llm_recordings_dir)

    result = extract_demo_requirements(llm, settings.llm_model)

    assert {requirement.type for requirement in result.requirements} == {"required", "preferred"}
