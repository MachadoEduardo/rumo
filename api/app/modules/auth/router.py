from fastapi import APIRouter, Response, status

from app.core.database import DatabaseSession
from app.core.errors import api_error
from app.core.security import create_access_token
from app.modules.auth.dependencies import CurrentUser
from app.modules.auth.models import User
from app.modules.auth.schemas import LoginRequest, RegisterRequest, UserPublic
from app.modules.auth.service import (
    EmailAlreadyRegisteredError,
    authenticate_user,
    register_user,
    revoke_all_sessions,
)
from app.modules.auth.session_cookie import clear_session_cookie, set_session_cookie

router = APIRouter(prefix="/auth", tags=["auth"])


def start_session(response: Response, user: User) -> None:
    set_session_cookie(response, create_access_token(user.id, user.token_version))


@router.post("/register", status_code=status.HTTP_201_CREATED, response_model=UserPublic)
def register(data: RegisterRequest, db: DatabaseSession, response: Response) -> User:
    try:
        user = register_user(db, data)
    except EmailAlreadyRegisteredError:
        raise api_error(
            status.HTTP_409_CONFLICT, "email_taken", "Já existe uma conta com este email."
        ) from None
    start_session(response, user)
    return user


@router.post("/login", response_model=UserPublic)
def login(data: LoginRequest, db: DatabaseSession, response: Response) -> User:
    user = authenticate_user(db, data.email, data.password)
    if user is None:
        raise api_error(
            status.HTTP_401_UNAUTHORIZED, "invalid_credentials", "Email ou senha incorretos."
        )
    start_session(response, user)
    return user


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(response: Response) -> None:
    clear_session_cookie(response)


@router.post("/logout-all", status_code=status.HTTP_204_NO_CONTENT)
def logout_all(current_user: CurrentUser, db: DatabaseSession, response: Response) -> None:
    revoke_all_sessions(db, current_user)
    clear_session_cookie(response)


@router.get("/me", response_model=UserPublic)
def me(current_user: CurrentUser) -> User:
    return current_user
