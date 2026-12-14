from typing import Literal

from sqlalchemy import BigInteger, Enum, FetchedValue, String
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, TimestampMixin

ColorTheme = Literal["light", "dark"]
WeekStartDay = Literal["monday", "sunday"]


class User(TimestampMixin, Base):
    __tablename__ = "users"

    user_id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    user_name: Mapped[str] = mapped_column(String(100))
    email: Mapped[str] = mapped_column(String(255))
    password_hash: Mapped[str | None] = mapped_column(String(255))
    google_sub: Mapped[str | None] = mapped_column(String(255))
    time_zone: Mapped[str] = mapped_column(String(64), server_default=FetchedValue())
    color_theme: Mapped[ColorTheme] = mapped_column(Enum("light", "dark"), server_default=FetchedValue())
    week_start_day: Mapped[WeekStartDay] = mapped_column(Enum("monday", "sunday"), server_default=FetchedValue())
