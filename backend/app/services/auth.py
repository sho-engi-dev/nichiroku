from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.security import hash_password, verify_password
from app.models import User
from app.services.google import GoogleIdentity, InvalidGoogleLogin
from app.services.user import create_user, find_user_by_email


class EmailLinkedToOtherGoogleAccount(Exception):
    pass


class EmailAlreadyRegistered(Exception):
    pass


def signup_with_password(db: Session, user_name: str, email: str, password: str) -> User:
    if find_user_by_email(db, email) is not None:
        raise EmailAlreadyRegistered()
    try:
        user = create_user(db, user_name=user_name, email=email, password_hash=hash_password(password))
        db.commit()
    except IntegrityError as error:
        # 同じメールでの同時登録は一意制約で弾かれる
        db.rollback()
        raise EmailAlreadyRegistered() from error
    return user


def authenticate_with_password(db: Session, email: str, password: str) -> User | None:
    user = find_user_by_email(db, email)
    if not verify_password(password, user.password_hash if user else None):
        return None
    return user


def login_with_google(db: Session, identity: GoogleIdentity) -> User:
    # 未確認のメールで既存アカウントに紐づけられないようにする
    if not identity.email_verified:
        raise InvalidGoogleLogin()

    user = db.scalar(select(User).where(User.google_sub == identity.sub))
    if user is not None:
        return user

    # 同じメールでパスワード登録済みなら、その利用者に紐づける
    user = find_user_by_email(db, identity.email)
    if user is not None:
        if user.google_sub is not None:
            raise EmailLinkedToOtherGoogleAccount()
        user.google_sub = identity.sub
        db.commit()
        return user

    user = create_user(
        db,
        user_name=identity.name or identity.email.split("@", 1)[0],
        email=identity.email,
        google_sub=identity.sub,
    )
    db.commit()
    return user
