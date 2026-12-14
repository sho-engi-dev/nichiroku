"""POST /api/auth/login"""

from collections.abc import Callable

from fastapi.testclient import TestClient

from app.core.cookies import SESSION_COOKIE_NAME
from app.models import User


def login(client: TestClient, email: str, password: str):
    return client.post("/api/auth/login", json={"email": email, "password": password})


def test_正しいメールとパスワードでログインでき利用者情報が返る(
    client: TestClient, make_user: Callable[..., User]
) -> None:
    user = make_user(email="taro@example.com", password="correct-password", name="山田太郎")

    response = login(client, "taro@example.com", "correct-password")

    assert response.status_code == 200
    assert response.json() == {
        "userId": user.user_id,
        "userName": "山田太郎",
        "email": "taro@example.com",
        "hasPassword": True,
        "timeZone": "Asia/Tokyo",
        "colorTheme": "light",
        "weekStartDay": "monday",
    }


def test_ログインするとHttpOnlyのセッションCookieが付く(
    client: TestClient, make_user: Callable[..., User]
) -> None:
    make_user()

    response = login(client, "taro@example.com", "correct-password")

    set_cookie = response.headers["set-cookie"]
    assert set_cookie.startswith(f"{SESSION_COOKIE_NAME}=")
    assert "HttpOnly" in set_cookie
    assert "SameSite=lax" in set_cookie
    assert "Path=/" in set_cookie


def test_メールアドレスの大文字小文字は区別しない(
    client: TestClient, make_user: Callable[..., User]
) -> None:
    make_user(email="taro@example.com")

    response = login(client, "Taro@Example.COM", "correct-password")

    assert response.status_code == 200


def test_パスワードが違うとログインできない(
    client: TestClient, make_user: Callable[..., User]
) -> None:
    make_user()

    response = login(client, "taro@example.com", "wrong-password")

    assert response.status_code == 401
    assert response.json() == {"detail": "invalid_credentials"}
    assert "set-cookie" not in response.headers


def test_登録されていないメールアドレスは同じエラーになる(client: TestClient) -> None:
    response = login(client, "nobody@example.com", "correct-password")

    assert response.status_code == 401
    assert response.json() == {"detail": "invalid_credentials"}


def test_Googleだけで登録した人はパスワードでログインできない(
    client: TestClient, make_user: Callable[..., User]
) -> None:
    make_user(password=None, google_sub="google-sub-1")

    response = login(client, "taro@example.com", "")

    assert response.status_code == 401
    assert response.json() == {"detail": "invalid_credentials"}


def test_メールアドレスの形が正しくないと入力エラー(client: TestClient) -> None:
    response = login(client, "not-an-email", "correct-password")

    assert response.status_code == 422
