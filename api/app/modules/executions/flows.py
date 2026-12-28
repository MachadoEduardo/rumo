from collections.abc import Callable, Generator
from contextlib import contextmanager
from dataclasses import dataclass
from uuid import UUID

from sqlmodel import Session

from app.integrations.llm.llm_client import LlmClient, LlmError
from app.modules.executions.llm_calls import PERMANENT_LLM_ERRORS, StepLlmClient
from app.modules.executions.models import (
    AgentExecutionAttempt,
    AgentExecutionStep,
    StepStatus,
)
from app.shared.clock import utc_now

Notifier = Callable[[UUID], None]
"""Called after every committed change, with the execution id (Redis pub/sub in the worker)."""


class ExecutionError(Exception):
    """An error with a stable code the frontend can turn into a message. Worth trying again,
    unless it is permanent."""

    code = "unexpected_error"

    def __init__(self, detail: str = "", code: str | None = None) -> None:
        super().__init__(detail or self.code)
        if code:
            self.code = code


class PermanentExecutionError(ExecutionError):
    """Trying again would fail the same way (invalid input, deleted resume)."""


def error_code_of(error: Exception) -> str:
    if isinstance(error, (ExecutionError, LlmError)):
        return error.code
    return ExecutionError.code


def is_permanent(error: Exception) -> bool:
    return isinstance(error, (PermanentExecutionError, *PERMANENT_LLM_ERRORS))


class ExecutionContext:
    """What a flow receives to run: which attempt it is and how to mark its steps."""

    def __init__(
        self,
        db: Session,
        attempt: AgentExecutionAttempt,
        steps: list[AgentExecutionStep],
        notify: Notifier,
        llm: LlmClient,
    ) -> None:
        self._db = db
        self._llm = llm
        self._current_step_id: UUID | None = None
        self._attempt = attempt
        self._steps = {step.step_key: step for step in steps}
        self._notify = notify

    @property
    def db(self) -> Session:
        """For the flow to read its input and save its result. Agents never receive it."""
        return self._db

    @property
    def execution_id(self) -> UUID:
        return self._attempt.execution_id

    @property
    def attempt_number(self) -> int:
        return self._attempt.number

    @property
    def llm(self) -> LlmClient:
        """A client that records each call under the step running now."""
        if self._current_step_id is None:
            raise RuntimeError("LLM calls must happen inside context.step(...)")
        return StepLlmClient(self._llm, self._db, self._current_step_id)

    def _save(self, step: AgentExecutionStep) -> None:
        self._db.add(step)
        self._db.commit()
        self._notify(self._attempt.execution_id)

    @contextmanager
    def step(self, step_key: str) -> Generator[None]:
        """Marks the step running, then succeeded or failed depending on how the block ends:

        with context.step("reading_resume"):
            ...
        """
        step = self._steps[step_key]
        step.status = StepStatus.RUNNING
        step.started_at = utc_now()
        self._save(step)
        # Read here, not in `llm`: loading it there would flush the rows the flow left pending.
        self._current_step_id = step.id
        try:
            yield
            step.status = StepStatus.SUCCEEDED
            step.finished_at = utc_now()
            # Also saves the result, which the database may refuse: that is a step failure too.
            self._save(step)
        except Exception as error:
            # Saving the failure commits, and half of a result must not go along.
            self._db.rollback()
            step.status = StepStatus.FAILED
            step.error_code = error_code_of(error)
            step.finished_at = utc_now()
            self._save(step)
            raise
        finally:
            self._current_step_id = None


@dataclass(frozen=True)
class Flow:
    flow_type: str
    step_keys: tuple[str, ...]
    run: Callable[[ExecutionContext], None]
    find_subject: Callable[[Session, UUID], UUID | None] | None = None
    """From an execution id to what it works on, such as a resume or a match."""
