from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from functools import lru_cache
from uuid import UUID

import jwt
from pwdlib import PasswordHash
from pwdlib.hashers.argon2 import Argon2Hasher

from app.core.config import get_settings

SESSION_DURATION = timedelta(days=7)
JWT_ALGORITHM = "HS256"

# The minimum OWASP recommends for Argon2id. The library's default takes seconds per login on
# the 0.1 CPU of the free hosting.
_password_hash = PasswordHash((Argon2Hasher(memory_cost=19456, time_cost=2, parallelism=1),))


def hash_password(password: str) -> str:
    return _password_hash.hash(password)


# For accounts that nobody signs in to with a password. It has the format of a real hash, so
# checking it fails like a wrong password, and no password produces an all-zero digest.
UNUSABLE_PASSWORD_HASH = f"$argon2id$v=19$m=19456,t=2,p=1${'A' * 22}${'A' * 43}"


def verify_password(password: str, password_hash: str) -> bool:
    return _password_hash.verify(password, password_hash)


@lru_cache
def _unused_account_hash() -> str:
    return hash_password("no-account-matches-this-email")


def spend_password_verification_time(password: str) -> None:
    """Keeps a login for an unknown email as slow as a wrong password, so timing does not
    reveal which emails have an account."""
    verify_password(password, _unused_account_hash())


@dataclass(frozen=True)
class TokenClaims:
    user_id: UUID
    token_version: int


class InvalidTokenError(Exception):
    pass


def create_access_token(user_id: UUID, token_version: int) -> str:
    now = datetime.now(UTC)
    payload = {
        "sub": str(user_id),
        "tv": token_version,
        "iat": now,
        "exp": now + SESSION_DURATION,
    }
    secret = get_settings().jwt_secret.get_secret_value()
    return jwt.encode(payload, secret, algorithm=JWT_ALGORITHM)


def decode_access_token(token: str) -> TokenClaims:
    secret = get_settings().jwt_secret.get_secret_value()
    try:
        payload = jwt.decode(
            token,
            secret,
            algorithms=[JWT_ALGORITHM],
            options={"require": ["exp", "sub", "tv"]},
        )
        return TokenClaims(user_id=UUID(payload["sub"]), token_version=int(payload["tv"]))
    except (jwt.PyJWTError, ValueError) as error:
        raise InvalidTokenError from error
