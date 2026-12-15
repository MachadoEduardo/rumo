from typing import Annotated
from uuid import UUID

from fastapi import Depends, status

from app.core.database import DatabaseSession
from app.core.errors import api_error
from app.integrations.storage.build import get_file_storage
from app.integrations.storage.file_storage import FileStorage
from app.modules.auth.dependencies import CurrentUser
from app.modules.resumes.models import Resume
from app.modules.resumes.service import find_user_resume

FileStorageDependency = Annotated[FileStorage, Depends(get_file_storage)]


def get_owned_resume(resume_id: UUID, current_user: CurrentUser, db: DatabaseSession) -> Resume:
    # Someone else's resume answers exactly like a missing one, so ids cannot be probed.
    resume = find_user_resume(db, current_user.id, resume_id)
    if resume is None:
        raise api_error(
            status.HTTP_404_NOT_FOUND, "resume_not_found", "Não encontramos esse currículo."
        )
    return resume


OwnedResume = Annotated[Resume, Depends(get_owned_resume)]
