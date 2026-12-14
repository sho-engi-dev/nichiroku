from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Response, status

from app.core.cookies import clear_session_cookie, set_session_cookie
from app.core.mail import Mailer, get_mailer
from app.dependencies import CurrentUser, DbSession, get_google_verifier
from app.schemas.auth import (
    GoogleLoginRequest,
    LoginRequest,
    PasswordResetConfirmRequest,
    PasswordResetRequest,
    SignupRequest,
)
from app.schemas.user import UserResponse
from app.services.auth import (
    EmailAlreadyRegistered,
    EmailLinkedToOtherGoogleAccount,
    authenticate_with_password,
    login_with_google,
    signup_with_password,
)
from app.services.google import GoogleLoginNotConfigured, GoogleVerifier, InvalidGoogleLogin
from app.services.password_reset import InvalidResetToken, reset_password, send_password_reset_mail

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/login")
def login(body: LoginRequest, db: DbSession, response: Response) -> UserResponse:
    user = authenticate_with_password(db, body.email, body.password)
    if user is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "invalid_credentials")
    set_session_cookie(response, user.user_id)
    return UserResponse.from_user(user)


@router.post("/signup", status_code=status.HTTP_201_CREATED)
def signup(body: SignupRequest, db: DbSession, response: Response) -> UserResponse:
    try:
        user = signup_with_password(db, body.user_name, body.email, body.password)
    except EmailAlreadyRegistered:
        raise HTTPException(status.HTTP_409_CONFLICT, "email_already_registered") from None
    set_session_cookie(response, user.user_id)
    return UserResponse.from_user(user)


@router.post("/google")
def google_login(
    body: GoogleLoginRequest,
    db: DbSession,
    response: Response,
    verify: Annotated[GoogleVerifier, Depends(get_google_verifier)],
) -> UserResponse:
    try:
        user = login_with_google(db, verify(body.code))
    except InvalidGoogleLogin:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "invalid_google_login") from None
    except EmailLinkedToOtherGoogleAccount:
        raise HTTPException(status.HTTP_409_CONFLICT, "email_linked_to_other_google_account") from None
    except GoogleLoginNotConfigured:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "google_login_not_configured") from None
    set_session_cookie(response, user.user_id)
    return UserResponse.from_user(user)


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(response: Response) -> None:
    clear_session_cookie(response)


@router.get("/me")
def me(user: CurrentUser) -> UserResponse:
    return UserResponse.from_user(user)


@router.post("/password-reset", status_code=status.HTTP_204_NO_CONTENT)
def request_password_reset(
    body: PasswordResetRequest, db: DbSession, mailer: Annotated[Mailer, Depends(get_mailer)]
) -> None:
    # 未登録のメールでも同じ応答にして、登録の有無を推測させない
    send_password_reset_mail(db, mailer, body.email)


@router.post("/password-reset/confirm", status_code=status.HTTP_204_NO_CONTENT)
def confirm_password_reset(body: PasswordResetConfirmRequest, db: DbSession) -> None:
    try:
        reset_password(db, body.token, body.new_password)
    except InvalidResetToken:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "invalid_reset_token") from None
