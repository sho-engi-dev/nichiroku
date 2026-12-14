from typing import Annotated

from fastapi import Cookie, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.cookies import SESSION_COOKIE_NAME
from app.core.db import get_db
from app.core.security import read_session_token
from app.models import User
from app.services.google import GoogleVerifier, verify_google_code

DbSession = Annotated[Session, Depends(get_db)]


def get_current_user(
    db: DbSession,
    session_token: Annotated[str | None, Cookie(alias=SESSION_COOKIE_NAME)] = None,
) -> User:
    user_id = read_session_token(session_token) if session_token else None
    user = db.get(User, user_id) if user_id is not None else None
    if user is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "not_authenticated")
    return user


CurrentUser = Annotated[User, Depends(get_current_user)]


def get_google_verifier() -> GoogleVerifier:
    # テストで差し替えられるように依存関係にしている
    return verify_google_code
