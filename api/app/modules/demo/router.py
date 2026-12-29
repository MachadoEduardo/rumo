from fastapi import APIRouter, Response, status

from app.core.config import get_settings
from app.core.database import DatabaseSession
from app.core.errors import api_error
from app.modules.auth.dependencies import OptionalUser
from app.modules.auth.router import start_session
from app.modules.auth.schemas import UserPublic
from app.modules.demo.schemas import DemoSession
from app.modules.demo.service import start_demo
from app.modules.executions.dependencies import JobQueueDependency
from app.modules.resumes.dependencies import FileStorageDependency

router = APIRouter(prefix="/demo", tags=["demo"])


@router.post("", status_code=status.HTTP_201_CREATED)
def start(
    visitor: OptionalUser,
    db: DatabaseSession,
    queue: JobQueueDependency,
    storage: FileStorageDependency,
    response: Response,
) -> DemoSession:
    if not get_settings().demo_mode:
        raise api_error(
            status.HTTP_404_NOT_FOUND, "demo_unavailable", "A demonstração não está disponível."
        )
    user, match_id = start_demo(db, queue, storage, visitor)
    start_session(response, user)
    return DemoSession(
        user=UserPublic.model_validate(user, from_attributes=True), match_id=match_id
    )
