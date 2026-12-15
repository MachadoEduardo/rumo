import base64
import json
from datetime import UTC, datetime, timedelta
from uuid import UUID

import jwt
import pytest
from fastapi.testclient import TestClient
from httpx2 import Response
from sqlmodel import Session, select

from app.core.config import get_settings
from app.modules.auth.models import User
from app.modules.auth.session_cookie import SESSION_COOKIE_NAME

VALID_ACCOUNT = {"name": "Ana Ribeiro", "email": "ana@example.com", "password": "senha-segura-1"}


def register(api: TestClient, **overrides: str) -> Response:
    return api.post("/auth/register", json={**VALID_ACCOUNT, **overrides})


def login(api: TestClient, email: str, password: str) -> Response:
    return api.post("/auth/login", json={"email": email, "password": password})


def error_code(response: Response) -> str:
    return response.json()["detail"]["code"]


def encode_segment(data: dict[str, object]) -> str:
    raw = json.dumps(data).encode()
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode()


def test_register_creates_account_and_starts_session(api: TestClient) -> None:
    response = register(api)

    assert response.status_code == 201
    assert set(response.json()) == {"id", "name", "email", "created_at"}
    assert api.cookies.get(SESSION_COOKIE_NAME)
    set_cookie = response.headers["set-cookie"].lower()
    assert "httponly" in set_cookie
    assert "samesite=lax" in set_cookie
    assert "max-age=604800" in set_cookie


def test_register_normalizes_email(api: TestClient) -> None:
    response = register(api, email="  Ana@Example.COM ")

    assert response.json()["email"] == "ana@example.com"


def test_register_rejects_email_already_used_with_different_case(api: TestClient) -> None:
    register(api)

    response = register(api, email="ANA@example.com")

    assert response.status_code == 409
    assert error_code(response) == "email_taken"


@pytest.mark.parametrize(
    "field_override",
    [
        {"name": "A"},
        {"email": "ana-sem-arroba.com"},
        {"password": "curta"},
        {"password": "x" * 129},
    ],
)
def test_register_rejects_invalid_input(api: TestClient, field_override: dict[str, str]) -> None:
    response = register(api, **field_override)

    assert response.status_code == 422


def test_invalid_input_is_not_repeated_in_the_answer(api: TestClient) -> None:
    response = register(api, password="curta")

    assert response.status_code == 422
    assert response.json()["detail"][0]["loc"] == ["body", "password"]
    assert "curta" not in response.text


def test_register_only_accepts_json(api: TestClient) -> None:
    response = api.post("/auth/register", data=VALID_ACCOUNT)

    assert response.status_code == 422


def test_login_rejects_json_sent_as_plain_text(api: TestClient) -> None:
    """A form on another site can send text/plain without a CORS preflight, so accepting it
    would reopen CSRF."""
    register(api)
    api.cookies.clear()

    response = api.post(
        "/auth/login",
        content=json.dumps(
            {"email": VALID_ACCOUNT["email"], "password": VALID_ACCOUNT["password"]}
        ),
        headers={"content-type": "text/plain"},
    )

    assert response.status_code == 422
    assert not api.cookies.get(SESSION_COOKIE_NAME)


def test_password_is_stored_as_argon2_hash(api: TestClient, db: Session) -> None:
    register(api)

    user = db.exec(select(User).where(User.email == VALID_ACCOUNT["email"])).one()

    assert user.password_hash.startswith("$argon2id$")
    assert VALID_ACCOUNT["password"] not in user.password_hash


def test_login_with_correct_password_starts_session(api: TestClient) -> None:
    register(api)
    api.cookies.clear()

    response = login(api, "Ana@Example.com", VALID_ACCOUNT["password"])

    assert response.status_code == 200
    assert api.cookies.get(SESSION_COOKIE_NAME)


def test_login_failure_does_not_reveal_whether_email_exists(api: TestClient) -> None:
    register(api)
    api.cookies.clear()

    wrong_password = login(api, VALID_ACCOUNT["email"], "senha-errada")
    unknown_email = login(api, "ninguem@example.com", "senha-errada")

    assert wrong_password.status_code == unknown_email.status_code == 401
    assert wrong_password.json() == unknown_email.json()
    assert error_code(wrong_password) == "invalid_credentials"


def test_me_returns_the_logged_in_user(api: TestClient) -> None:
    register(api)

    response = api.get("/auth/me")

    assert response.status_code == 200
    assert response.json()["name"] == VALID_ACCOUNT["name"]


def test_me_requires_a_session(api: TestClient) -> None:
    response = api.get("/auth/me")

    assert response.status_code == 401
    assert error_code(response) == "not_authenticated"


def use_session_token(api: TestClient, token: str) -> None:
    api.cookies.clear()
    api.cookies.set(SESSION_COOKIE_NAME, token)


def session_token_for_new_user(api: TestClient) -> tuple[str, UUID]:
    response = register(api)
    return api.cookies[SESSION_COOKIE_NAME], UUID(response.json()["id"])


def test_me_accepts_a_valid_token_sent_by_cookie(api: TestClient) -> None:
    token, _ = session_token_for_new_user(api)
    use_session_token(api, token)

    assert api.get("/auth/me").status_code == 200


def test_me_rejects_expired_token(api: TestClient) -> None:
    _, user_id = session_token_for_new_user(api)
    past = datetime.now(UTC) - timedelta(days=8)
    expired = jwt.encode(
        {"sub": str(user_id), "tv": 0, "iat": past, "exp": past + timedelta(days=7)},
        get_settings().jwt_secret.get_secret_value(),
        algorithm="HS256",
    )
    use_session_token(api, expired)

    assert api.get("/auth/me").status_code == 401


def test_me_rejects_token_with_forged_signature(api: TestClient) -> None:
    _, user_id = session_token_for_new_user(api)
    forged = jwt.encode(
        {"sub": str(user_id), "tv": 0, "exp": datetime.now(UTC) + timedelta(days=1)},
        "a-different-secret-with-at-least-32-chars",
        algorithm="HS256",
    )
    use_session_token(api, forged)

    assert api.get("/auth/me").status_code == 401


def test_me_rejects_unsigned_token(api: TestClient) -> None:
    _, user_id = session_token_for_new_user(api)
    expires = int((datetime.now(UTC) + timedelta(days=1)).timestamp())
    header = encode_segment({"alg": "none", "typ": "JWT"})
    payload = encode_segment({"sub": str(user_id), "tv": 0, "exp": expires})
    use_session_token(api, f"{header}.{payload}.")

    assert api.get("/auth/me").status_code == 401


def test_logout_ends_the_session(api: TestClient) -> None:
    register(api)

    response = api.post("/auth/logout")

    assert response.status_code == 204
    assert api.get("/auth/me").status_code == 401


def test_logout_all_invalidates_tokens_copied_elsewhere(api: TestClient) -> None:
    token, _ = session_token_for_new_user(api)

    assert api.post("/auth/logout-all").status_code == 204
    use_session_token(api, token)

    assert api.get("/auth/me").status_code == 401
