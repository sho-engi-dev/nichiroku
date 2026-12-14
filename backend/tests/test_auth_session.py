"""GET /api/auth/me, POST /api/auth/logout"""

from collections.abc import Callable
from datetime import timedelta

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.cookies import SESSION_COOKIE_NAME
from app.core.security import create_session_token
from app.models import User


def test_ログインしていなければ未認証になる(client: TestClient) -> None:
    response = client.get("/api/auth/me")

    assert response.status_code == 401
    assert response.json() == {"detail": "not_authenticated"}


def test_ログイン後はCookieで自分の情報を取れる(
    client: TestClient, make_user: Callable[..., User]
) -> None:
    user = make_user()
    client.post("/api/auth/login", json={"email": "taro@example.com", "password": "correct-password"})

    response = client.get("/api/auth/me")

    assert response.status_code == 200
    assert response.json()["userId"] == user.user_id


def test_書き換えたトークンは受け付けない(
    client: TestClient, make_user: Callable[..., User]
) -> None:
    user = make_user()
    token = create_session_token(user.user_id)
    client.cookies.set(SESSION_COOKIE_NAME, token[:-2] + "xx")

    response = client.get("/api/auth/me")

    assert response.status_code == 401


def test_期限切れのトークンは受け付けない(
    client: TestClient, make_user: Callable[..., User]
) -> None:
    user = make_user()
    client.cookies.set(SESSION_COOKIE_NAME, create_session_token(user.user_id, lifetime=timedelta(seconds=-1)))

    response = client.get("/api/auth/me")

    assert response.status_code == 401


def test_消された利用者のトークンは受け付けない(
    client: TestClient, db: Session, make_user: Callable[..., User]
) -> None:
    user = make_user()
    client.cookies.set(SESSION_COOKIE_NAME, create_session_token(user.user_id))
    db.delete(user)
    db.commit()

    response = client.get("/api/auth/me")

    assert response.status_code == 401


def test_ログアウトするとCookieが消えて未認証に戻る(
    client: TestClient, make_user: Callable[..., User]
) -> None:
    make_user()
    client.post("/api/auth/login", json={"email": "taro@example.com", "password": "correct-password"})

    response = client.post("/api/auth/logout")

    assert response.status_code == 204
    assert client.get("/api/auth/me").status_code == 401
