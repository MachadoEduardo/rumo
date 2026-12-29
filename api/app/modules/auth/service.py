import uuid
from datetime import datetime

from sqlalchemy.exc import IntegrityError
from sqlmodel import Session, col, func, select

from app.core.security import (
    UNUSABLE_PASSWORD_HASH,
    TokenClaims,
    hash_password,
    spend_password_verification_time,
    verify_password,
)
from app.modules.auth.models import User
from app.modules.auth.schemas import RegisterRequest


class EmailAlreadyRegisteredError(Exception):
    pass


def register_user(db: Session, data: RegisterRequest) -> User:
    user = User(name=data.name, email=data.email, password_hash=hash_password(data.password))
    db.add(user)
    try:
        db.commit()
    except IntegrityError as error:
        db.rollback()
        raise EmailAlreadyRegisteredError from error
    db.refresh(user)
    return user


def new_demo_user() -> User:
    """Not saved yet. The email only has to be unique."""
    return User(
        name="Visitante",
        email=f"visitante-{uuid.uuid4().hex}@example.com",
        password_hash=UNUSABLE_PASSWORD_HASH,
        is_demo=True,
    )


def lock_demo_users(db: Session, created_before: datetime, limit: int) -> list[User]:
    """The oldest ones, locked until the commit. Those another request is already deleting are
    skipped."""
    query = (
        select(User)
        .where(col(User.is_demo), User.created_at < created_before)
        .order_by(col(User.created_at))
        .limit(limit)
        .with_for_update(skip_locked=True)
    )
    return list(db.exec(query))


def count_demo_users(db: Session, created_after: datetime) -> int:
    query = (
        select(func.count())
        .select_from(User)
        .where(col(User.is_demo), User.created_at >= created_after)
    )
    return db.exec(query).one()


def authenticate_user(db: Session, email: str, password: str) -> User | None:
    user = db.exec(select(User).where(User.email == email)).first()
    if user is None:
        spend_password_verification_time(password)
        return None
    if not verify_password(password, user.password_hash):
        return None
    return user


def find_user_for_token(db: Session, claims: TokenClaims) -> User | None:
    user = db.get(User, claims.user_id)
    if user is None or user.token_version != claims.token_version:
        return None
    return user


def revoke_all_sessions(db: Session, user: User) -> None:
    user.token_version += 1
    db.add(user)
    db.commit()
