import uuid
from datetime import datetime
from enum import StrEnum
from typing import Self

from pydantic import BaseModel, model_validator

from app.agents.resume_parser.contract import ParsedResume
from app.modules.executions.schemas import ExecutionPublic
from app.modules.resumes.extraction_checks import is_safe
from app.modules.resumes.models import ResumeFileType


class ResumeStatus(StrEnum):
    IMPORTING = "importing"
    IMPORT_FAILED = "import_failed"
    READY_FOR_REVIEW = "ready_for_review"
    CONFIRMED = "confirmed"


class ResumeSummary(BaseModel):
    id: uuid.UUID
    title: str
    file_type: ResumeFileType
    created_at: datetime
    status: ResumeStatus
    match_count: int
    confirmed_at: datetime | None


class ResumeDetail(ResumeSummary):
    execution: ExecutionPublic | None
    extraction: ParsedResume | None
    confirmed_content: ParsedResume | None


class ReviewedResume(ParsedResume):
    """The same format as the extraction, but an unsafe link is refused instead of dropped:
    here a person typed it and needs to know."""

    @model_validator(mode="after")
    def check_links(self) -> Self:
        project_links = [project.link for project in self.projects if project.link is not None]
        for link in [*self.personal_information.links, *project_links]:
            if not is_safe(link):
                raise ValueError("Links must start with http:// or https://")
        return self
