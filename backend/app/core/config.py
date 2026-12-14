import os
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parents[2] / ".env")


def _required(name: str) -> str:
    value = os.environ.get(name)
    if not value:
        raise RuntimeError(f"環境変数 {name} が設定されていません")
    return value


def _optional(name: str) -> str | None:
    return os.environ.get(name) or None


@dataclass(frozen=True)
class GoogleSettings:
    client_id: str
    client_secret: str


@dataclass(frozen=True)
class SmtpSettings:
    host: str
    port: int
    user: str
    password: str
    mail_from: str


@dataclass(frozen=True)
class Settings:
    database_url: str
    secret_key: str
    app_url: str
    cookie_secure: bool
    google: GoogleSettings | None
    smtp: SmtpSettings | None


def _google_settings() -> GoogleSettings | None:
    client_id = _optional("GOOGLE_CLIENT_ID")
    client_secret = _optional("GOOGLE_CLIENT_SECRET")
    if client_id is None or client_secret is None:
        return None
    return GoogleSettings(client_id=client_id, client_secret=client_secret)


def _smtp_settings() -> SmtpSettings | None:
    host = _optional("SMTP_HOST")
    if host is None:
        return None
    user = _required("SMTP_USER")
    return SmtpSettings(
        host=host,
        port=int(os.environ.get("SMTP_PORT", "587")),
        user=user,
        password=_required("SMTP_PASSWORD"),
        mail_from=os.environ.get("MAIL_FROM") or user,
    )


@lru_cache
def get_settings() -> Settings:
    secret_key = _required("SECRET_KEY")
    if len(secret_key) < 32:
        raise RuntimeError("SECRET_KEY は32文字以上にしてください")
    return Settings(
        database_url=_required("DATABASE_URL"),
        secret_key=secret_key,
        app_url=os.environ.get("APP_URL", "http://localhost:5173").rstrip("/"),
        cookie_secure=os.environ.get("COOKIE_SECURE", "true").lower() != "false",
        google=_google_settings(),
        smtp=_smtp_settings(),
    )
