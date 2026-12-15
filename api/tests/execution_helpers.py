from uuid import UUID

from sqlmodel import Session

from app.integrations.queue.job_queue import JobQueue
from app.modules.executions.models import AgentExecution
from app.modules.executions.service import start_execution


def start_flow(db: Session, queue: JobQueue, user_id: UUID, flow_type: str) -> AgentExecution:
    execution = AgentExecution(user_id=user_id, flow_type=flow_type)
    start_execution(db, queue, execution)
    return execution
