import uuid
from datetime import datetime

from pydantic import BaseModel

from app.modules.executions.models import ExecutionStatus, StepStatus


class ExecutionStepPublic(BaseModel):
    key: str
    status: StepStatus
    started_at: datetime | None
    finished_at: datetime | None


class ExecutionPublic(BaseModel):
    """What the frontend sees. Attempt number, error and steps come from the latest attempt;
    error_detail never leaves the server."""

    id: uuid.UUID
    flow_type: str
    status: ExecutionStatus
    attempt_number: int
    max_attempts: int
    next_attempt_at: datetime | None
    error_code: str | None
    created_at: datetime
    steps: list[ExecutionStepPublic]


class ActiveExecution(BaseModel):
    flow_type: str
    subject_id: uuid.UUID
