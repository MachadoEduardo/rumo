import logging
from uuid import UUID

from sqlmodel import Session

from app.integrations.llm.llm_client import (
    LlmAuthError,
    LlmClient,
    LlmError,
    LlmQuotaExhaustedError,
    LlmRecordingMissingError,
    LlmRequest,
    LlmRequestRejectedError,
    LlmResponse,
)
from app.modules.executions.models import AgentCall, AgentCallStatus
from app.shared.clock import utc_now

logger = logging.getLogger(__name__)

PERMANENT_LLM_ERRORS = (
    LlmQuotaExhaustedError,
    LlmAuthError,
    LlmRequestRejectedError,
    LlmRecordingMissingError,
)


class StepLlmClient:
    """Records every call in agent_calls, linked to the step it runs in. Agents only see an
    LlmClient, so they never touch the database. No transaction stays open while the model
    answers, which would hold a database connection for several seconds."""

    def __init__(self, inner: LlmClient, db: Session, step_id: UUID) -> None:
        self._inner = inner
        self._db = db
        self._step_id = step_id
        self.provider = inner.provider

    def generate(self, request: LlmRequest) -> LlmResponse:
        self._end_transaction()
        call = AgentCall(
            step_id=self._step_id,
            provider=self.provider,
            model=request.model,
            status=AgentCallStatus.FAILED,
            system_prompt=request.system_prompt,
            user_prompt=request.user_prompt,
            output_schema=request.output_schema,
            started_at=utc_now(),
            finished_at=utc_now(),
        )
        try:
            response = self._inner.generate(request)
        except Exception as error:
            call.error_code = error.code if isinstance(error, LlmError) else "unexpected_error"
            call.error_detail = str(error)
            self._save(call)
            raise
        call.status = AgentCallStatus.SUCCEEDED
        call.response_text = response.text
        call.input_tokens = response.input_tokens
        call.output_tokens = response.output_tokens
        self._save(call)
        return response

    def _end_transaction(self) -> None:
        if self._db.new or self._db.dirty or self._db.deleted:
            raise RuntimeError("Rows must be added after the last LLM call of the step")
        self._db.commit()

    def _save(self, call: AgentCall) -> None:
        call.finished_at = utc_now()
        self._db.add(call)
        self._db.commit()
        logger.info(
            "LLM call %s %s: %s, %s in / %s out tokens, %.2f s",
            call.provider,
            call.model,
            call.error_code or call.status,
            call.input_tokens,
            call.output_tokens,
            (call.finished_at - call.started_at).total_seconds(),
        )
