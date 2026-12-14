"""POST /api/auth/google"""

from collections.abc import Callable
from datetime import time

from fastapi.testclient import TestClient
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import Reminder, ReportHeading, Tag, User
from app.services.google import GoogleIdentity


def identity(
    sub: str = "google-sub-1",
    email: str = "taro@example.com",
    email_verified: bool = True,
    name: str | None = "山田太郎",
) -> GoogleIdentity:
    return GoogleIdentity(sub=sub, email=email, email_verified=email_verified, name=name)


def google_login(client: TestClient, code: str = "valid-code"):
    return client.post("/api/auth/google", json={"code": code})


def count_users(db: Session) -> int:
    return db.scalar(select(func.count()).select_from(User)) or 0


def test_Googleで登録済みの人はそのままログインできる(
    client: TestClient, db: Session, make_user: Callable[..., User], google_codes: dict[str, GoogleIdentity]
) -> None:
    user = make_user(password=None, google_sub="google-sub-1")
    google_codes["valid-code"] = identity()
    users_before = count_users(db)

    response = google_login(client)

    assert response.status_code == 200
    assert response.json()["userId"] == user.user_id
    assert response.json()["hasPassword"] is False
    assert count_users(db) == users_before
    assert client.get("/api/auth/me").status_code == 200


def test_同じメールでパスワード登録済みの人はGoogleが紐づく(
    client: TestClient, db: Session, make_user: Callable[..., User], google_codes: dict[str, GoogleIdentity]
) -> None:
    user = make_user(email="taro@example.com", google_sub=None)
    google_codes["valid-code"] = identity(email="Taro@example.com")

    response = google_login(client)

    assert response.status_code == 200
    assert response.json()["userId"] == user.user_id
    db.refresh(user)
    assert user.google_sub == "google-sub-1"


def test_初めての人は登録され既定の見出し通知タグが作られる(
    client: TestClient, db: Session, google_codes: dict[str, GoogleIdentity]
) -> None:
    google_codes["valid-code"] = identity(email="hanako@example.com", name="佐藤花子")

    response = google_login(client)

    assert response.status_code == 200
    body = response.json()
    assert body["userName"] == "佐藤花子"
    assert body["email"] == "hanako@example.com"
    assert body["hasPassword"] is False

    user_id = body["userId"]
    headings = db.scalars(
        select(ReportHeading).where(ReportHeading.user_id == user_id).order_by(ReportHeading.heading_position)
    ).all()
    assert [(h.heading_kind, h.heading_label) for h in headings] == [
        ("done", "やったこと"),
        ("tomorrow", "明日やること"),
        ("note", "所感"),
    ]

    reminders = db.scalars(select(Reminder).where(Reminder.user_id == user_id)).all()
    assert {(r.reminder_kind, r.is_reminder_enabled, r.reminder_send_time) for r in reminders} == {
        ("report", True, time(21, 0)),
        ("due", True, time(18, 0)),
        ("habit", False, None),
    }

    tags = db.scalars(select(Tag).where(Tag.user_id == user_id).order_by(Tag.tag_id)).all()
    assert [t.tag_name for t in tags] == ["仕事", "学習", "生活"]


def test_Googleに名前がなければメールの前半を名前にする(
    client: TestClient, google_codes: dict[str, GoogleIdentity]
) -> None:
    google_codes["valid-code"] = identity(email="hanako@example.com", name=None)

    response = google_login(client)

    assert response.json()["userName"] == "hanako"


def test_メールが未確認のGoogleアカウントは受け付けない(
    client: TestClient, db: Session, google_codes: dict[str, GoogleIdentity]
) -> None:
    google_codes["valid-code"] = identity(email_verified=False)
    users_before = count_users(db)

    response = google_login(client)

    assert response.status_code == 401
    assert response.json() == {"detail": "invalid_google_login"}
    assert count_users(db) == users_before


def test_検証できないコードは受け付けない(client: TestClient) -> None:
    response = google_login(client, code="broken-code")

    assert response.status_code == 401
    assert response.json() == {"detail": "invalid_google_login"}
    assert "set-cookie" not in response.headers


def test_メールが別のGoogleアカウントに紐づいていたら受け付けない(
    client: TestClient, make_user: Callable[..., User], google_codes: dict[str, GoogleIdentity]
) -> None:
    make_user(email="taro@example.com", google_sub="google-sub-OTHER")
    google_codes["valid-code"] = identity(sub="google-sub-1", email="taro@example.com")

    response = google_login(client)

    assert response.status_code == 409
    assert response.json() == {"detail": "email_linked_to_other_google_account"}
