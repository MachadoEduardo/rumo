from uuid import UUID

import pytest
from sqlmodel import Session, col, select

from app.core.security import hash_password
from app.integrations.queue.job_queue import Job
from app.modules.auth.models import User
from app.modules.executions import registry
from app.modules.executions.flows import ExecutionContext, Flow, PermanentExecutionError
from app.modules.executions.models import (
    AgentExecution,
    AgentExecutionAttempt,
    AgentExecutionStep,
    AttemptStatus,
    ExecutionStatus,
)
from app.modules.executions.processing import (
    ProcessOutcome,
    begin_attempt,
    close_abandoned_attempt,
    process_execution,
)
from app.modules.executions.service import (
    ExecutionInProgressError,
    QueueUnavailableError,
    describe_execution,
)
from app.shared.clock import utc_now
from tests.execution_helpers import start_flow
from tests.llm_fakes import DEMO_ANSWER, FakeLlmClient


class RecordingQueue:
    def __init__(self) -> None:
        self.jobs: list[Job] = []

    def enqueue(self, job: Job) -> None:
        self.jobs.append(job)


class BrokenQueue:
    def enqueue(self, job: Job) -> None:
        raise ConnectionError("Redis is down")


class NotificationLog:
    def __init__(self) -> None:
        self.execution_ids: list[UUID] = []

    def __call__(self, execution_id: UUID) -> None:
        self.execution_ids.append(execution_id)


def seconds_until(moment) -> float:
    return (moment - utc_now()).total_seconds()


@pytest.fixture
def user(db: Session) -> User:
    user = User(name="Ana", email="ana@example.com", password_hash=hash_password("senha-segura"))
    db.add(user)
    db.commit()
    return user


def start(db: Session, user: User, flow_type: str = "demo.success") -> AgentExecution:
    return start_flow(db, RecordingQueue(), user.id, flow_type)


def run(db: Session, execution: AgentExecution, notify: NotificationLog | None = None):
    return process_execution(
        db, execution.id, notify or NotificationLog(), FakeLlmClient(DEMO_ANSWER)
    )


def attempts_of(db: Session, execution: AgentExecution) -> list[AgentExecutionAttempt]:
    query = (
        select(AgentExecutionAttempt)
        .where(AgentExecutionAttempt.execution_id == execution.id)
        .order_by(col(AgentExecutionAttempt.number))
    )
    return list(db.exec(query))


# Starting


def test_start_creates_a_pending_execution_and_enqueues_its_id(db: Session, user: User) -> None:
    queue = RecordingQueue()

    execution = start_flow(db, queue, user.id, "demo.success")

    assert execution.status == ExecutionStatus.PENDING
    assert queue.jobs == [Job(execution_id=execution.id)]


def test_second_start_while_one_is_active_is_refused(db: Session, user: User) -> None:
    start(db, user)

    with pytest.raises(ExecutionInProgressError) as raised:
        start(db, user)

    # The demonstration flow works on nothing the screen could open.
    assert raised.value.active is None
    assert len(db.exec(select(AgentExecution)).all()) == 1


def test_execution_is_removed_when_the_queue_is_unavailable(db: Session, user: User) -> None:
    with pytest.raises(QueueUnavailableError):
        start_flow(db, BrokenQueue(), user.id, "demo.success")

    assert db.exec(select(AgentExecution)).all() == []


def test_before_the_first_attempt_the_plan_is_shown_as_pending_steps(
    db: Session, user: User
) -> None:
    view = describe_execution(db, start(db, user))

    assert view.attempt_number == 0
    assert [step.key for step in view.steps] == [
        "reading_resume",
        "analyzing_job",
        "comparing_requirements",
    ]
    assert {step.status for step in view.steps} == {"pending"}


# Processing


def test_successful_run_completes_every_step_and_notifies_each_change(
    db: Session, user: User
) -> None:
    execution = start(db, user)
    notifications = NotificationLog()

    result = run(db, execution, notifications)

    view = describe_execution(db, execution)
    assert result.outcome == ProcessOutcome.SUCCEEDED
    assert view.status == ExecutionStatus.SUCCEEDED
    assert view.attempt_number == 1
    assert {step.status for step in view.steps} == {"succeeded"}
    assert all(step.finished_at >= step.started_at for step in view.steps)
    # attempt started + (running, succeeded) per step + execution finished
    assert len(notifications.execution_ids) == 1 + 2 * 3 + 1


def test_temporary_failure_schedules_a_retry_that_then_succeeds(db: Session, user: User) -> None:
    execution = start(db, user, "demo.fail_once")

    first = run(db, execution)

    assert first.outcome == ProcessOutcome.RETRY_SCHEDULED
    assert seconds_until(first.retry_at) == pytest.approx(5, abs=1)
    view = describe_execution(db, execution)
    assert view.status == ExecutionStatus.RETRY_SCHEDULED
    assert view.error_code == "demo_simulated_failure"
    assert [step.status for step in view.steps] == ["succeeded", "failed", "pending"]

    second = run(db, execution)

    assert second.outcome == ProcessOutcome.SUCCEEDED
    assert describe_execution(db, execution).attempt_number == 2
    assert [attempt.status for attempt in attempts_of(db, execution)] == ["failed", "succeeded"]


def test_third_failure_fails_the_execution_after_growing_waits(db: Session, user: User) -> None:
    execution = start(db, user, "demo.fail")

    results = [run(db, execution) for _ in range(3)]

    outcomes = [result.outcome for result in results]
    assert outcomes == ["retry_scheduled", "retry_scheduled", "failed"]
    assert seconds_until(results[0].retry_at) == pytest.approx(5, abs=1)
    assert seconds_until(results[1].retry_at) == pytest.approx(30, abs=1)
    assert describe_execution(db, execution).status == ExecutionStatus.FAILED
    assert len(attempts_of(db, execution)) == 3


def test_permanent_error_fails_without_retrying(
    db: Session, user: User, monkeypatch: pytest.MonkeyPatch
) -> None:
    def run_invalid_input(context: ExecutionContext) -> None:
        with context.step("only_step"):
            raise PermanentExecutionError("Resume was deleted", code="resume_not_found")

    flow = Flow(flow_type="test.permanent", step_keys=("only_step",), run=run_invalid_input)
    monkeypatch.setitem(registry.FLOWS, flow.flow_type, flow)
    execution = start(db, user, flow.flow_type)

    result = run(db, execution)

    assert result.outcome == ProcessOutcome.FAILED
    assert describe_execution(db, execution).error_code == "resume_not_found"
    assert len(attempts_of(db, execution)) == 1


def test_log_of_a_refused_write_identifies_the_failure_without_its_values(
    db: Session, user: User, monkeypatch: pytest.MonkeyPatch, caplog: pytest.LogCaptureFixture
) -> None:
    def commit_a_repeated_email(context: ExecutionContext) -> None:
        with context.step("only_step"):
            context.db.add(
                User(name="Trecho do currículo", email="ana@example.com", password_hash="unused")
            )
            context.db.commit()

    flow = Flow(flow_type="test.refused", step_keys=("only_step",), run=commit_a_repeated_email)
    monkeypatch.setitem(registry.FLOWS, flow.flow_type, flow)
    execution = start(db, user, flow.flow_type)

    run(db, execution)

    assert "Trecho do currículo" not in caplog.text
    assert "ana@example.com" not in caplog.text
    assert f"Attempt 1 of execution {execution.id} failed (unexpected_error)" in caplog.text
    assert "IntegrityError, UniqueViolation 23505, constraint users_email_key" in caplog.text
    assert "in commit_a_repeated_email" in caplog.text
    assert "Trecho do currículo" in attempts_of(db, execution)[0].error_detail


def test_unexpected_exception_is_retried_with_a_generic_code(
    db: Session, user: User, monkeypatch: pytest.MonkeyPatch
) -> None:
    def run_with_bug(context: ExecutionContext) -> None:
        raise ValueError("bug")

    flow = Flow(flow_type="test.bug", step_keys=("only_step",), run=run_with_bug)
    monkeypatch.setitem(registry.FLOWS, flow.flow_type, flow)
    execution = start(db, user, flow.flow_type)

    result = run(db, execution)

    assert result.outcome == ProcessOutcome.RETRY_SCHEDULED
    view = describe_execution(db, execution)
    assert view.error_code == "unexpected_error"
    assert "ValueError" in attempts_of(db, execution)[0].error_detail


def test_result_refused_by_the_database_fails_the_step_with_the_real_error(
    db: Session, user: User, monkeypatch: pytest.MonkeyPatch
) -> None:
    def save_a_repeated_email(context: ExecutionContext) -> None:
        with context.step("only_step"):
            context.db.add(User(name="Bia", email="bia@example.com", password_hash="unused"))
            context.db.add(User(name="Outra Ana", email="ana@example.com", password_hash="unused"))

    flow = Flow(flow_type="test.refused", step_keys=("only_step",), run=save_a_repeated_email)
    monkeypatch.setitem(registry.FLOWS, flow.flow_type, flow)
    execution = start(db, user, flow.flow_type)

    results = [run(db, execution) for _ in range(3)]

    outcomes = [result.outcome for result in results]
    assert outcomes == ["retry_scheduled", "retry_scheduled", "failed"]
    assert seconds_until(results[0].retry_at) == pytest.approx(5, abs=1)
    assert seconds_until(results[1].retry_at) == pytest.approx(30, abs=1)
    view = describe_execution(db, execution)
    assert view.status == ExecutionStatus.FAILED
    assert [step.status for step in view.steps] == ["failed"]
    for attempt in attempts_of(db, execution):
        assert attempt.error_code == "unexpected_error"
        assert "IntegrityError" in attempt.error_detail
    assert db.exec(select(User.email)).all() == ["ana@example.com"]


def test_finished_execution_is_skipped_so_a_duplicate_job_does_nothing(
    db: Session, user: User
) -> None:
    execution = start(db, user)
    run(db, execution)

    assert run(db, execution).outcome == ProcessOutcome.SKIPPED
    assert len(attempts_of(db, execution)) == 1


def worker_died_during_attempt(db: Session, execution: AgentExecution, number: int) -> None:
    attempt, steps = begin_attempt(db, execution, registry.get_flow("demo.success"), number)
    steps[0].status = "running"
    steps[0].started_at = utc_now()
    db.add(steps[0])
    db.commit()


def test_attempt_left_running_by_a_dead_worker_is_closed_and_a_new_one_runs(
    db: Session, user: User
) -> None:
    execution = start(db, user)
    worker_died_during_attempt(db, execution, number=1)

    result = run(db, execution)

    assert result.outcome == ProcessOutcome.SUCCEEDED
    first, second = attempts_of(db, execution)
    assert (first.status, first.error_code) == (AttemptStatus.FAILED, "worker_lost")
    assert second.status == AttemptStatus.SUCCEEDED
    abandoned_step = db.exec(
        select(AgentExecutionStep).where(
            AgentExecutionStep.attempt_id == first.id, AgentExecutionStep.position == 0
        )
    ).one()
    assert abandoned_step.status == "failed"


def test_dead_worker_on_the_last_attempt_fails_the_execution(db: Session, user: User) -> None:
    execution = start(db, user)
    for number in (1, 2, 3):
        worker_died_during_attempt(db, execution, number)
        if number < 3:
            close_abandoned_attempt(db, execution.id)

    result = run(db, execution)

    assert result.outcome == ProcessOutcome.FAILED
    assert describe_execution(db, execution).error_code == "worker_lost"
