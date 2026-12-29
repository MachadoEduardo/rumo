import uuid

from pydantic import BaseModel

from app.modules.auth.schemas import UserPublic


class DemoSession(BaseModel):
    user: UserPublic
    match_id: uuid.UUID
