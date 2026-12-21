from typing import Annotated
from uuid import UUID

from fastapi import Depends, status

from app.core.database import DatabaseSession
from app.core.errors import api_error
from app.modules.auth.dependencies import CurrentUser
from app.modules.matching.models import JobMatch, JobMatchItem
from app.modules.matching.service import find_user_match


def get_owned_match(match_id: UUID, current_user: CurrentUser, db: DatabaseSession) -> JobMatch:
    # Someone else's analysis answers exactly like a missing one, so ids cannot be probed.
    match = find_user_match(db, current_user.id, match_id)
    if match is None:
        raise api_error(
            status.HTTP_404_NOT_FOUND, "match_not_found", "Não encontramos essa análise."
        )
    return match


OwnedMatch = Annotated[JobMatch, Depends(get_owned_match)]


def get_match_item(item_id: UUID, match: OwnedMatch, db: DatabaseSession) -> JobMatchItem:
    item = db.get(JobMatchItem, item_id)
    if item is None or item.match_id != match.id:
        raise api_error(
            status.HTTP_404_NOT_FOUND, "match_item_not_found", "Não encontramos esse requisito."
        )
    return item


OwnedMatchItem = Annotated[JobMatchItem, Depends(get_match_item)]
