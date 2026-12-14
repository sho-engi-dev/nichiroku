from app.models import User
from app.models.user import ColorTheme, WeekStartDay
from app.schemas.base import ApiModel


class UserResponse(ApiModel):
    user_id: int
    user_name: str
    email: str
    has_password: bool
    time_zone: str
    color_theme: ColorTheme
    week_start_day: WeekStartDay

    @classmethod
    def from_user(cls, user: User) -> "UserResponse":
        return cls(
            user_id=user.user_id,
            user_name=user.user_name,
            email=user.email,
            has_password=user.password_hash is not None,
            time_zone=user.time_zone,
            color_theme=user.color_theme,
            week_start_day=user.week_start_day,
        )
