from typing import Annotated

from pydantic import EmailStr, Field, StringConstraints

from app.schemas.base import ApiModel

NewPassword = Annotated[str, Field(min_length=8, max_length=128)]


class LoginRequest(ApiModel):
    email: EmailStr
    password: str


class SignupRequest(ApiModel):
    user_name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]
    email: Annotated[EmailStr, Field(max_length=255)]
    password: NewPassword


class GoogleLoginRequest(ApiModel):
    code: str


class PasswordResetRequest(ApiModel):
    email: EmailStr


class PasswordResetConfirmRequest(ApiModel):
    token: str
    new_password: NewPassword
