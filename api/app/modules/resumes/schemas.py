import uuid
from datetime import datetime

from pydantic import BaseModel

from app.modules.executions.schemas import ExecutionPublic
from app.modules.resumes.models import ResumeFileType


class UploadedResume(BaseModel):
    id: uuid.UUID
    title: str
    file_type: ResumeFileType
    created_at: datetime
    execution: ExecutionPublic
