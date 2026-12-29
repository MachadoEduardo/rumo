from fastapi import APIRouter, Response, status

from app.core.config import get_settings
from app.core.database import DatabaseSession
from app.core.errors import api_error
from app.modules.auth.dependencies import OptionalUser
from app.modules.auth.router import start_session
from app.modules.auth.schemas import UserPublic
from app.modules.demo.schemas import DemoSession
from app.modules.demo.service import create_demo_account, find_latest_match_id
from app.modules.executions.dependencies import JobQueueDependency
from app.modules.resumes.dependencies import FileStorageDependency

router = APIRouter(prefix="/demo", tags=["demo"])


@router.post("", status_code=status.HTTP_201_CREATED)
def start(
    user: OptionalUser,
    db: DatabaseSession,
    queue: JobQueueDependency,
    storage: FileStorageDependency,
    response: Response,
) -> DemoSession:
    """A visitor who already has an account goes back to it."""
    if not get_settings().demo_mode:
        raise api_error(
            status.HTTP_404_NOT_FOUND, "demo_unavailable", "A demonstração não está disponível."
        )
    match_id = find_latest_match_id(db, user) if user else None
    if user is None or match_id is None:
        user, match_id = create_demo_account(db, queue, storage)
    start_session(response, user)
    return DemoSession(
        user=UserPublic.model_validate(user, from_attributes=True), match_id=match_id
    )
