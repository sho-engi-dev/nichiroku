import logging
import smtplib
from dataclasses import dataclass
from email.message import EmailMessage
from typing import Protocol

from app.core.config import SmtpSettings, get_settings

logger = logging.getLogger(__name__)


@dataclass(frozen=True)
class SentMail:
    to: str
    subject: str
    body: str


class Mailer(Protocol):
    def send(self, mail: SentMail) -> None: ...


class SmtpMailer:
    def __init__(self, settings: SmtpSettings) -> None:
        self.settings = settings

    def send(self, mail: SentMail) -> None:
        message = EmailMessage()
        message["From"] = self.settings.mail_from
        message["To"] = mail.to
        message["Subject"] = mail.subject
        message.set_content(mail.body)
        with smtplib.SMTP(self.settings.host, self.settings.port, timeout=10) as smtp:
            smtp.starttls()
            smtp.login(self.settings.user, self.settings.password)
            smtp.send_message(message)


# SMTP を設定していないローカル環境用
class LogMailer:
    def send(self, mail: SentMail) -> None:
        logger.warning(
            "SMTP が未設定のため送信せずに表示します\n宛先: %s\n件名: %s\n%s", mail.to, mail.subject, mail.body
        )


def get_mailer() -> Mailer:
    smtp = get_settings().smtp
    return SmtpMailer(smtp) if smtp is not None else LogMailer()
