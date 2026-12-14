from sqlalchemy import BigInteger, Boolean, Enum, FetchedValue, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, TimestampMixin


class ReportHeading(TimestampMixin, Base):
    # 過去の日報が heading_id を参照するので、行は消さず is_heading_active で止める
    __tablename__ = "report_headings"

    heading_id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(BigInteger, ForeignKey("users.user_id", ondelete="CASCADE"))
    heading_kind: Mapped[str] = mapped_column(Enum("done", "tomorrow", "note", "custom"))
    heading_label: Mapped[str] = mapped_column(String(100))
    heading_position: Mapped[int] = mapped_column()
    is_heading_active: Mapped[bool] = mapped_column(Boolean, server_default=FetchedValue())
