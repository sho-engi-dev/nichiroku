from collections.abc import Callable
from dataclasses import dataclass

import requests
from google.auth.exceptions import GoogleAuthError
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token

from app.core.config import get_settings

_TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token"
# ポップアップで取得したコードは redirect_uri に "postmessage" を指定して交換する
_POPUP_REDIRECT_URI = "postmessage"


@dataclass(frozen=True)
class GoogleIdentity:
    sub: str
    email: str
    email_verified: bool
    name: str | None


class InvalidGoogleLogin(Exception):
    pass


class GoogleLoginNotConfigured(Exception):
    pass


GoogleVerifier = Callable[[str], GoogleIdentity]


def verify_google_code(code: str) -> GoogleIdentity:
    """画面から受け取った認可コードを ID トークンに交換し、検証する"""
    google = get_settings().google
    if google is None:
        raise GoogleLoginNotConfigured()

    try:
        token_response = requests.post(
            _TOKEN_ENDPOINT,
            data={
                "code": code,
                "client_id": google.client_id,
                "client_secret": google.client_secret,
                "redirect_uri": _POPUP_REDIRECT_URI,
                "grant_type": "authorization_code",
            },
            timeout=10,
        )
    except requests.RequestException as error:
        raise InvalidGoogleLogin() from error
    if token_response.status_code != 200:
        raise InvalidGoogleLogin()
    raw_id_token = token_response.json().get("id_token")
    if not isinstance(raw_id_token, str):
        raise InvalidGoogleLogin()

    try:
        claims = id_token.verify_oauth2_token(raw_id_token, google_requests.Request(), google.client_id)
    except (ValueError, GoogleAuthError) as error:
        raise InvalidGoogleLogin() from error

    sub = claims.get("sub")
    email = claims.get("email")
    name = claims.get("name")
    if not isinstance(sub, str) or not isinstance(email, str):
        raise InvalidGoogleLogin()
    return GoogleIdentity(
        sub=sub,
        email=email,
        email_verified=claims.get("email_verified") is True,
        name=name if isinstance(name, str) and name else None,
    )
