from typing import Annotated

from fastapi import Cookie, Depends, status

from app.core.database import DatabaseSession
from app.core.errors import api_error
from app.core.security import InvalidTokenError, decode_access_token
from app.modules.auth.models import User
from app.modules.auth.service import find_user_for_token
from app.modules.auth.session_cookie import SESSION_COOKIE_NAME


def get_current_user(
    db: DatabaseSession,
    session_token: Annotated[str | None, Cookie(alias=SESSION_COOKIE_NAME)] = None,
) -> User:
    not_authenticated = api_error(
        status.HTTP_401_UNAUTHORIZED, "not_authenticated", "Entre na sua conta para continuar."
    )
    if not session_token:
        raise not_authenticated
    try:
        claims = decode_access_token(session_token)
    except InvalidTokenError:
        raise not_authenticated from None

    user = find_user_for_token(db, claims)
    if user is None:
        raise not_authenticated
    return user


CurrentUser = Annotated[User, Depends(get_current_user)]
