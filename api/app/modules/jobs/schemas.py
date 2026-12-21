import uuid
from datetime import datetime
from typing import Annotated

from pydantic import BaseModel, StringConstraints

from app.modules.jobs.models import RequirementCategory, RequirementType

Name = Annotated[str, StringConstraints(strip_whitespace=True, max_length=160)]


class JobUpdate(BaseModel):
    """Only the fields that are sent change. An empty name clears it."""

    title: Name | None = None
    company: Name | None = None


class RequirementUpdate(BaseModel):
    type: RequirementType | None = None
    removed: bool | None = None


class RequirementPublic(BaseModel):
    id: uuid.UUID
    text: str
    source_quote: str
    type: RequirementType
    category: RequirementCategory
    min_experience_months: int | None
    is_removed: bool


class JobDetail(BaseModel):
    id: uuid.UUID
    title: str | None
    company: str | None
    description: str
    created_at: datetime
    requirements: list[RequirementPublic]
