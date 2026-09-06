import nodemailer from "nodemailer"

import type { EmailContent } from "./templates"

export type Mailer = {
  send: (to: string, content: EmailContent) => Promise<void>
}

const FROM_NAME = "日録"

// Gmail の SMTP（アプリパスワード）で送る。他の SMTP に替えるときはここだけ変える
export function createGmailMailer(user: string, pass: string): Mailer {
  const transport = nodemailer.createTransport({
    service: "gmail",
    auth: { user, pass },
  })
  return {
    async send(to, content) {
      await transport.sendMail({
        from: { name: FROM_NAME, address: user },
        to,
        subject: content.subject,
        text: content.text,
        html: content.html,
      })
    },
  }
}
