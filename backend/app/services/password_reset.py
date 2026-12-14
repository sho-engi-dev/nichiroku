from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.mail import Mailer, SentMail
from app.core.security import (
    PASSWORD_RESET_LIFETIME,
    create_password_reset_token,
    hash_password,
    password_fingerprint,
    read_password_reset_token,
)
from app.models import User
from app.services.user import find_user_by_email


class InvalidResetToken(Exception):
    pass


def send_password_reset_mail(db: Session, mailer: Mailer, email: str) -> None:
    user = find_user_by_email(db, email)
    if user is None:
        return
    token = create_password_reset_token(user.user_id, user.password_hash)
    link = f"{get_settings().app_url}/reset-password/confirm?token={token}"
    minutes = int(PASSWORD_RESET_LIFETIME.total_seconds() // 60)
    mailer.send(
        SentMail(
            to=user.email,
            subject="【日録】パスワードの再設定",
            body=(
                f"{user.user_name} さん\n\n"
                "パスワードの再設定を受け付けました。下のリンクから新しいパスワードを設定してください。\n"
                f"{link}\n\n"
                f"リンクの有効期限は{minutes}分です。心当たりがない場合は、このメールを破棄してください。\n"
            ),
        )
    )


def reset_password(db: Session, token: str, new_password: str) -> None:
    decoded = read_password_reset_token(token)
    if decoded is None:
        raise InvalidResetToken()
    user_id, fingerprint = decoded
    user = db.get(User, user_id)
    if user is None or password_fingerprint(user.password_hash) != fingerprint:
        raise InvalidResetToken()
    user.password_hash = hash_password(new_password)
    db.commit()
