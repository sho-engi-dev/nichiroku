from datetime import time

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Reminder, ReportHeading, Tag, User

DEFAULT_HEADINGS: list[tuple[str, str]] = [
    ("done", "やったこと"),
    ("tomorrow", "明日やること"),
    ("note", "所感"),
]

DEFAULT_REMINDERS: list[tuple[str, bool, time | None]] = [
    ("report", True, time(21, 0)),
    ("due", True, time(18, 0)),
    ("habit", False, None),
]

DEFAULT_TAG_NAMES: list[str] = ["仕事", "学習", "生活"]


def find_user_by_email(db: Session, email: str) -> User | None:
    # 照合順序が大文字小文字を区別しないので lower() は不要
    return db.scalar(select(User).where(User.email == email))


def create_user(
    db: Session,
    *,
    user_name: str,
    email: str,
    password_hash: str | None = None,
    google_sub: str | None = None,
) -> User:
    """既定の見出し・通知・タグもまとめて作る。commit は呼び出し側で行う"""
    user = User(user_name=user_name, email=email, password_hash=password_hash, google_sub=google_sub)
    db.add(user)
    db.flush()

    for position, (kind, label) in enumerate(DEFAULT_HEADINGS, start=1):
        db.add(ReportHeading(user_id=user.user_id, heading_kind=kind, heading_label=label, heading_position=position))
    for kind, enabled, send_time in DEFAULT_REMINDERS:
        db.add(
            Reminder(
                user_id=user.user_id,
                reminder_kind=kind,
                is_reminder_enabled=enabled,
                reminder_send_time=send_time,
            )
        )
    for name in DEFAULT_TAG_NAMES:
        db.add(Tag(user_id=user.user_id, tag_name=name))
    db.flush()
    return user
