import hashlib
from datetime import UTC, datetime, timedelta

import jwt
from pwdlib import PasswordHash

from app.core.config import get_settings

_password_hash = PasswordHash.recommended()

# 未登録のメールでも照合に同じ時間をかけ、登録の有無を推測させない
_DUMMY_HASH = _password_hash.hash("dummy-password-for-timing")

SESSION_LIFETIME = timedelta(days=30)
PASSWORD_RESET_LIFETIME = timedelta(hours=1)
_ALGORITHM = "HS256"

# 再設定用のトークンをログイン用に使い回されないよう、用途を入れて照合する
_PURPOSE_SESSION = "session"
_PURPOSE_PASSWORD_RESET = "password_reset"


def hash_password(password: str) -> str:
    return _password_hash.hash(password)


def verify_password(password: str, password_hash: str | None) -> bool:
    if password_hash is None:
        _password_hash.verify(password, _DUMMY_HASH)
        return False
    return _password_hash.verify(password, password_hash)


def _encode(user_id: int, purpose: str, lifetime: timedelta, extra: dict[str, str] | None = None) -> str:
    now = datetime.now(UTC)
    payload: dict[str, object] = {"sub": str(user_id), "purpose": purpose, "iat": now, "exp": now + lifetime}
    payload.update(extra or {})
    return jwt.encode(payload, get_settings().secret_key, algorithm=_ALGORITHM)


def _decode(token: str, purpose: str) -> dict[str, object] | None:
    try:
        payload: dict[str, object] = jwt.decode(token, get_settings().secret_key, algorithms=[_ALGORITHM])
    except jwt.InvalidTokenError:
        return None
    subject = payload.get("sub")
    if payload.get("purpose") != purpose or not isinstance(subject, str) or not subject.isdigit():
        return None
    return payload


def create_session_token(user_id: int, lifetime: timedelta = SESSION_LIFETIME) -> str:
    return _encode(user_id, _PURPOSE_SESSION, lifetime)


def read_session_token(token: str) -> int | None:
    payload = _decode(token, _PURPOSE_SESSION)
    return int(str(payload["sub"])) if payload else None


# パスワードが変わると値も変わるので、再設定リンクは一度使うと無効になる
def password_fingerprint(password_hash: str | None) -> str:
    return hashlib.sha256((password_hash or "").encode()).hexdigest()[:16]


def create_password_reset_token(user_id: int, current_password_hash: str | None) -> str:
    return _encode(
        user_id,
        _PURPOSE_PASSWORD_RESET,
        PASSWORD_RESET_LIFETIME,
        {"pwd": password_fingerprint(current_password_hash)},
    )


def read_password_reset_token(token: str) -> tuple[int, str] | None:
    """(利用者 ID, 発行時のパスワードの指紋) を返す"""
    payload = _decode(token, _PURPOSE_PASSWORD_RESET)
    if payload is None:
        return None
    fingerprint = payload.get("pwd")
    if not isinstance(fingerprint, str):
        return None
    return int(str(payload["sub"])), fingerprint
