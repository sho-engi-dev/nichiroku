import os
from collections.abc import Callable, Iterator

# app の import より前に設定する
os.environ["DATABASE_URL"] = os.environ.get(
    "TEST_DATABASE_URL",
    "mysql+pymysql://nichiroku:nichiroku_local@127.0.0.1:3307/nichiroku?charset=utf8mb4",
)
os.environ["SECRET_KEY"] = "test-secret-key-0123456789abcdef0123456789abcdef"
os.environ["APP_URL"] = "http://localhost:5173"
# TestClient は http なので Secure の Cookie は送り返されない
os.environ["COOKIE_SECURE"] = "false"
# .env に本物の値があっても使わない。空文字にしておくと load_dotenv で上書きされない
for name in ("GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET", "SMTP_HOST", "SMTP_USER", "SMTP_PASSWORD"):
    os.environ[name] = ""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.db import engine, get_db
from app.core.mail import SentMail, get_mailer
from app.core.security import hash_password
from app.dependencies import get_google_verifier
from app.main import app
from app.models import User
from app.services.google import GoogleIdentity, InvalidGoogleLogin


@pytest.fixture
def db() -> Iterator[Session]:
    connection = engine.connect()
    transaction = connection.begin()
    # アプリ側の commit は SAVEPOINT 止まりにして、最後に全体をロールバックする
    session = Session(bind=connection, join_transaction_mode="create_savepoint")
    try:
        yield session
    finally:
        session.close()
        transaction.rollback()
        connection.close()


@pytest.fixture
def google_codes() -> dict[str, GoogleIdentity]:
    return {}


@pytest.fixture
def sent_mails() -> list[SentMail]:
    return []


class RecordingMailer:
    def __init__(self, sent: list[SentMail]) -> None:
        self.sent = sent

    def send(self, mail: SentMail) -> None:
        self.sent.append(mail)


@pytest.fixture
def client(
    db: Session, google_codes: dict[str, GoogleIdentity], sent_mails: list[SentMail]
) -> Iterator[TestClient]:
    def fake_google_verifier(code: str) -> GoogleIdentity:
        identity = google_codes.get(code)
        if identity is None:
            raise InvalidGoogleLogin()
        return identity

    app.dependency_overrides[get_db] = lambda: db
    app.dependency_overrides[get_google_verifier] = lambda: fake_google_verifier
    app.dependency_overrides[get_mailer] = lambda: RecordingMailer(sent_mails)
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture
def make_user(db: Session) -> Callable[..., User]:
    def _make_user(
        email: str = "taro@example.com",
        password: str | None = "correct-password",
        google_sub: str | None = None,
        name: str = "山田太郎",
    ) -> User:
        user = User(
            user_name=name,
            email=email,
            password_hash=hash_password(password) if password is not None else None,
            google_sub=google_sub,
        )
        db.add(user)
        db.commit()
        return user

    return _make_user
