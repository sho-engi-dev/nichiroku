from datetime import date, time

from sqlalchemy import BigInteger, Boolean, Date, Enum, ForeignKey, Time
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, TimestampMixin


class Reminder(TimestampMixin, Base):
    __tablename__ = "reminders"

    user_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("users.user_id", ondelete="CASCADE"), primary_key=True
    )
    reminder_kind: Mapped[str] = mapped_column(Enum("report", "due", "habit"), primary_key=True)
    is_reminder_enabled: Mapped[bool] = mapped_column(Boolean)
    reminder_send_time: Mapped[time | None] = mapped_column(Time)
    reminder_last_sent_date: Mapped[date | None] = mapped_column(Date)
