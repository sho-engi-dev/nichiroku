"""POST /api/auth/password-reset, /api/auth/password-reset/confirm"""

import re
from collections.abc import Callable

from fastapi.testclient import TestClient

from app.core.cookies import SESSION_COOKIE_NAME
from app.core.mail import SentMail
from app.models import User


def request_reset(client: TestClient, email: str = "taro@example.com"):
    return client.post("/api/auth/password-reset", json={"email": email})


def confirm_reset(client: TestClient, token: str, new_password: str = "new-password-123"):
    return client.post("/api/auth/password-reset/confirm", json={"token": token, "newPassword": new_password})


def token_from(mail: SentMail) -> str:
    match = re.search(r"/reset-password/confirm\?token=([\w.\-]+)", mail.body)
    assert match is not None, mail.body
    return match.group(1)


def test_登録済みのメールアドレスに再設定リンクを送る(
    client: TestClient, make_user: Callable[..., User], sent_mails: list[SentMail]
) -> None:
    make_user(email="taro@example.com")

    response = request_reset(client)

    assert response.status_code == 204
    assert len(sent_mails) == 1
    assert sent_mails[0].to == "taro@example.com"
    assert "http://localhost:5173/reset-password/confirm?token=" in sent_mails[0].body


def test_未登録のメールアドレスでも同じ応答でメールは送らない(
    client: TestClient, sent_mails: list[SentMail]
) -> None:
    response = request_reset(client, "nobody@example.com")

    assert response.status_code == 204
    assert sent_mails == []


def test_リンクのトークンで新しいパスワードにでき古いパスワードは使えなくなる(
    client: TestClient, make_user: Callable[..., User], sent_mails: list[SentMail]
) -> None:
    make_user(email="taro@example.com", password="correct-password")
    request_reset(client)

    response = confirm_reset(client, token_from(sent_mails[0]), "new-password-123")

    assert response.status_code == 204
    old = client.post("/api/auth/login", json={"email": "taro@example.com", "password": "correct-password"})
    new = client.post("/api/auth/login", json={"email": "taro@example.com", "password": "new-password-123"})
    assert old.status_code == 401
    assert new.status_code == 200


def test_同じリンクは2回使えない(
    client: TestClient, make_user: Callable[..., User], sent_mails: list[SentMail]
) -> None:
    make_user()
    request_reset(client)
    token = token_from(sent_mails[0])
    confirm_reset(client, token, "new-password-123")

    response = confirm_reset(client, token, "another-password-456")

    assert response.status_code == 400
    assert response.json() == {"detail": "invalid_reset_token"}


def test_壊れたトークンは受け付けない(client: TestClient) -> None:
    response = confirm_reset(client, "broken.token.value")

    assert response.status_code == 400
    assert response.json() == {"detail": "invalid_reset_token"}


def test_再設定のトークンはログイン状態としては使えない(
    client: TestClient, make_user: Callable[..., User], sent_mails: list[SentMail]
) -> None:
    make_user()
    request_reset(client)
    client.cookies.set(SESSION_COOKIE_NAME, token_from(sent_mails[0]))

    response = client.get("/api/auth/me")

    assert response.status_code == 401


def test_新しいパスワードも8文字以上(
    client: TestClient, make_user: Callable[..., User], sent_mails: list[SentMail]
) -> None:
    make_user()
    request_reset(client)

    response = confirm_reset(client, token_from(sent_mails[0]), "short7!")

    assert response.status_code == 422


def test_Googleだけで登録した人も再設定でパスワードを持てる(
    client: TestClient, make_user: Callable[..., User], sent_mails: list[SentMail]
) -> None:
    make_user(email="taro@example.com", password=None, google_sub="google-sub-1")
    request_reset(client)

    confirm_reset(client, token_from(sent_mails[0]), "new-password-123")

    login = client.post("/api/auth/login", json={"email": "taro@example.com", "password": "new-password-123"})
    assert login.status_code == 200
    assert login.json()["hasPassword"] is True
