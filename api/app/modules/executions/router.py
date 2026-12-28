from fastapi import APIRouter

from app.core.database import DatabaseSession
from app.modules.executions.dependencies import OwnedExecution
from app.modules.executions.schemas import ExecutionPublic
from app.modules.executions.service import describe_execution

router = APIRouter(prefix="/executions", tags=["executions"])


@router.get("/{execution_id}")
def get_execution(execution: OwnedExecution, db: DatabaseSession) -> ExecutionPublic:
    return describe_execution(db, execution)
