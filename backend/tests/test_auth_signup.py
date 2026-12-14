"""POST /api/auth/signup"""

from collections.abc import Callable

from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Reminder, ReportHeading, Tag, User


def signup(
    client: TestClient, name: str = "佐藤花子", email: str = "hanako@example.com", password: str = "password123"
):
    return client.post("/api/auth/signup", json={"userName": name, "email": email, "password": password})


def test_登録するとログイン状態になり利用者情報が返る(client: TestClient) -> None:
    response = signup(client)

    assert response.status_code == 201
    body = response.json()
    assert body["userName"] == "佐藤花子"
    assert body["email"] == "hanako@example.com"
    assert body["hasPassword"] is True
    assert client.get("/api/auth/me").json()["userId"] == body["userId"]


def test_登録すると既定の見出し通知タグが作られる(client: TestClient, db: Session) -> None:
    user_id = signup(client).json()["userId"]

    assert len(db.scalars(select(ReportHeading).where(ReportHeading.user_id == user_id)).all()) == 3
    assert len(db.scalars(select(Reminder).where(Reminder.user_id == user_id)).all()) == 3
    assert len(db.scalars(select(Tag).where(Tag.user_id == user_id)).all()) == 3


def test_登録したパスワードでログインできる(client: TestClient) -> None:
    signup(client, email="hanako@example.com", password="password123")
    client.post("/api/auth/logout")

    response = client.post("/api/auth/login", json={"email": "hanako@example.com", "password": "password123"})

    assert response.status_code == 200


def test_パスワードはハッシュにして保存する(client: TestClient, db: Session) -> None:
    user_id = signup(client, password="password123").json()["userId"]

    user = db.get(User, user_id)
    assert user is not None
    assert user.password_hash is not None
    assert "password123" not in user.password_hash


def test_名前の前後の空白は取り除く(client: TestClient) -> None:
    response = signup(client, name="  佐藤花子  ")

    assert response.json()["userName"] == "佐藤花子"


def test_登録済みのメールアドレスは使えない(client: TestClient, make_user: Callable[..., User]) -> None:
    make_user(email="hanako@example.com")

    response = signup(client, email="Hanako@Example.com")

    assert response.status_code == 409
    assert response.json() == {"detail": "email_already_registered"}
    assert "set-cookie" not in response.headers


def test_パスワードは8文字以上(client: TestClient) -> None:
    response = signup(client, password="short7!")

    assert response.status_code == 422


def test_名前が空白だけなら入力エラー(client: TestClient) -> None:
    response = signup(client, name="   ")

    assert response.status_code == 422
