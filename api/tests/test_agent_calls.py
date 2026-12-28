from collections.abc import Callable

import pytest
from pydantic import BaseModel
from sqlalchemy.exc import IntegrityError
from sqlmodel import Session, select

from app.core.security import hash_password
from app.integrations.llm.llm_client import (
    LlmAuthError,
    LlmClient,
    LlmError,
    LlmInvalidResponseError,
    LlmQuotaExhaustedError,
    LlmRateLimitError,
    LlmRecordingMissingError,
    LlmRequestRejectedError,
    LlmUnavailableError,
)
from app.integrations.llm.structured import generate_structured
from app.modules.auth.models import User
from app.modules.executions import registry
from app.modules.executions.flows import ExecutionContext, Flow
from app.modules.executions.models import (
    AgentCall,
    AgentCallStatus,
    AgentExecution,
    AgentExecutionAttempt,
    AgentExecutionStep,
    ExecutionStatus,
    StepStatus,
)
from app.modules.executions.processing import begin_attempt, process_execution
from app.shared.clock import utc_now
from tests.execution_helpers import start_flow
from tests.llm_fakes import FakeLlmClient, TransactionSpyLlmClient, sample_request

FLOW_TYPE = "test.llm"
STEP = "analyzing_job"


class Queue:
    def enqueue(self, job: object) -> None:
        return None


@pytest.fixture
def user(db: Session) -> User:
    user = User(name="Ana", email="ana@example.com", password_hash=hash_password("senha-segura"))
    db.add(user)
    db.commit()
    return user


def use_flow(monkeypatch: pytest.MonkeyPatch, run: Callable[[ExecutionContext], None]) -> None:
    monkeypatch.setitem(registry.FLOWS, FLOW_TYPE, Flow(FLOW_TYPE, (STEP,), run))


def call_once(context: ExecutionContext) -> None:
    with context.step(STEP):
        context.llm.generate(sample_request())


def run_execution(db: Session, user: User, llm: LlmClient) -> AgentExecution:
    execution = start_flow(db, Queue(), user.id, FLOW_TYPE)
    process_execution(db, execution.id, lambda execution_id: None, llm)
    db.refresh(execution)
    return execution


def calls_of(db: Session) -> list[AgentCall]:
    return list(db.exec(select(AgentCall)))


def only_step(db: Session) -> AgentExecutionStep:
    return db.exec(select(AgentExecutionStep)).one()


def test_successful_call_is_recorded_under_its_step(
    db: Session, user: User, monkeypatch: pytest.MonkeyPatch
) -> None:
    use_flow(monkeypatch, call_once)

    execution = run_execution(db, user, FakeLlmClient(text='{"requirements": []}'))

    [call] = calls_of(db)
    request = sample_request()
    assert execution.status == ExecutionStatus.SUCCEEDED
    assert call.step_id == only_step(db).id
    assert call.status == AgentCallStatus.SUCCEEDED
    assert (call.provider, call.model) == ("fake", request.model)
    assert (call.system_prompt, call.user_prompt) == (request.system_prompt, request.user_prompt)
    assert call.output_schema == request.output_schema
    assert call.response_text == '{"requirements": []}'
    assert (call.input_tokens, call.output_tokens) == (120, 30)
    assert call.finished_at >= call.started_at


def test_failed_call_is_recorded_with_its_error_code(
    db: Session, user: User, monkeypatch: pytest.MonkeyPatch
) -> None:
    use_flow(monkeypatch, call_once)

    run_execution(db, user, FakeLlmClient(error=LlmUnavailableError("Gemini timed out")))

    [call] = calls_of(db)
    assert call.status == AgentCallStatus.FAILED
    assert call.error_code == "llm_unavailable"
    assert call.error_detail == "Gemini timed out"
    assert call.response_text is None
    assert only_step(db).error_code == "llm_unavailable"


@pytest.mark.parametrize(
    "error",
    [LlmRateLimitError("429"), LlmUnavailableError("503"), LlmInvalidResponseError("cut")],
    ids=lambda error: error.code,
)
def test_temporary_llm_errors_schedule_a_new_attempt(
    db: Session, user: User, monkeypatch: pytest.MonkeyPatch, error: LlmError
) -> None:
    use_flow(monkeypatch, call_once)

    execution = run_execution(db, user, FakeLlmClient(error=error))

    assert execution.status == ExecutionStatus.RETRY_SCHEDULED


@pytest.mark.parametrize(
    "error",
    [
        LlmQuotaExhaustedError("daily quota"),
        LlmAuthError("invalid key"),
        LlmRequestRejectedError("400"),
        LlmRecordingMissingError("abc123"),
    ],
    ids=lambda error: error.code,
)
def test_permanent_llm_errors_fail_at_once(
    db: Session, user: User, monkeypatch: pytest.MonkeyPatch, error: LlmError
) -> None:
    use_flow(monkeypatch, call_once)

    execution = run_execution(db, user, FakeLlmClient(error=error))

    attempt = db.exec(select(AgentExecutionAttempt)).one()
    assert execution.status == ExecutionStatus.FAILED
    assert attempt.error_code == error.code


class Answer(BaseModel):
    requirements: list[str]


def test_answer_outside_the_contract_keeps_the_call_and_fails_the_step(
    db: Session, user: User, monkeypatch: pytest.MonkeyPatch
) -> None:
    def ask_structured(context: ExecutionContext) -> None:
        with context.step(STEP):
            generate_structured(
                context.llm, model="m", system_prompt="s", user_prompt="u", output_type=Answer
            )

    use_flow(monkeypatch, ask_structured)

    execution = run_execution(db, user, FakeLlmClient(text='{"items": []}'))

    [call] = calls_of(db)
    assert call.status == AgentCallStatus.SUCCEEDED
    assert call.response_text == '{"items": []}'
    assert only_step(db).status == StepStatus.FAILED
    assert only_step(db).error_code == "llm_invalid_response"
    assert execution.status == ExecutionStatus.RETRY_SCHEDULED


def test_no_transaction_stays_open_during_a_call(
    db: Session, user: User, monkeypatch: pytest.MonkeyPatch
) -> None:
    def read_then_call_twice(context: ExecutionContext) -> None:
        with context.step(STEP):
            context.db.exec(select(User)).all()
            context.llm.generate(sample_request())
            context.db.exec(select(User)).all()
            context.llm.generate(sample_request())

    use_flow(monkeypatch, read_then_call_twice)
    llm = TransactionSpyLlmClient(FakeLlmClient(), db)

    execution = run_execution(db, user, llm)

    assert execution.status == ExecutionStatus.SUCCEEDED
    assert llm.open_transactions == [False, False]


def add_a_row(db: Session) -> None:
    db.add(User(name="Bia", email="bia@example.com", password_hash="unused"))


def change_a_row(db: Session) -> None:
    db.exec(select(User)).one().name = "Bia"


def delete_a_row(db: Session) -> None:
    db.delete(db.exec(select(User)).one())


@pytest.mark.parametrize("leave_pending", [add_a_row, change_a_row, delete_a_row])
def test_call_with_unsaved_rows_is_refused_and_saves_none_of_them(
    db: Session,
    user: User,
    monkeypatch: pytest.MonkeyPatch,
    leave_pending: Callable[[Session], None],
) -> None:
    def call_with_unsaved_rows(context: ExecutionContext) -> None:
        with context.step(STEP):
            llm = context.llm
            leave_pending(context.db)
            llm.generate(sample_request())

    use_flow(monkeypatch, call_with_unsaved_rows)
    llm = FakeLlmClient()

    run_execution(db, user, llm)

    assert llm.requests == []
    assert only_step(db).status == StepStatus.FAILED
    assert [saved.name for saved in db.exec(select(User))] == ["Ana"]


def test_llm_is_only_available_inside_a_step(db: Session, user: User) -> None:
    execution = start_flow(db, Queue(), user.id, "demo.success")
    attempt, steps = begin_attempt(db, execution, registry.get_flow("demo.success"), number=1)
    context = ExecutionContext(db, attempt, steps, lambda i: None, FakeLlmClient())

    with pytest.raises(RuntimeError):
        _ = context.llm
    with context.step("reading_resume"):
        assert context.llm.provider == "fake"
    with pytest.raises(RuntimeError):
        _ = context.llm


def test_deleting_the_execution_deletes_its_calls(
    db: Session, user: User, monkeypatch: pytest.MonkeyPatch
) -> None:
    use_flow(monkeypatch, call_once)
    execution = run_execution(db, user, FakeLlmClient())

    db.delete(execution)
    db.commit()

    assert calls_of(db) == []


def new_call(step: AgentExecutionStep, **values: object) -> AgentCall:
    fields: dict[str, object] = {
        "step_id": step.id,
        "provider": "fake",
        "model": "m",
        "system_prompt": "s",
        "user_prompt": "u",
        "output_schema": {},
        "started_at": utc_now(),
        "finished_at": utc_now(),
    }
    return AgentCall.model_validate(fields | values)


@pytest.mark.parametrize(
    "values",
    [
        {"status": AgentCallStatus.SUCCEEDED, "input_tokens": 1, "output_tokens": 1},
        {"status": AgentCallStatus.FAILED},
        {
            "status": AgentCallStatus.SUCCEEDED,
            "response_text": "{}",
            "input_tokens": -1,
            "output_tokens": 1,
        },
    ],
    ids=["succeeded-without-answer", "failed-without-error-code", "negative-tokens"],
)
def test_database_rejects_incoherent_calls(
    db: Session, user: User, monkeypatch: pytest.MonkeyPatch, values: dict[str, object]
) -> None:
    use_flow(monkeypatch, lambda context: None)
    run_execution(db, user, FakeLlmClient())

    db.add(new_call(only_step(db), **values))
    with pytest.raises(IntegrityError):
        db.flush()
