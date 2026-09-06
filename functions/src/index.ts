import { initializeApp } from "firebase-admin/app"
import { getAuth } from "firebase-admin/auth"
import { getFirestore, Timestamp, type DocumentData } from "firebase-admin/firestore"
import { logger } from "firebase-functions"
import { defineSecret } from "firebase-functions/params"
import { onSchedule } from "firebase-functions/v2/scheduler"

import { createGmailMailer } from "./mailer"
import { decideReminders, type TaskLite } from "./reminders"
import {
  DEFAULT_TIME_ZONE,
  hasAnyReminderEnabled,
  reminderSettingsFromData,
  reminderStateFromData,
} from "./settings"

initializeApp()

const SMTP_USER = defineSecret("SMTP_USER")
const SMTP_PASS = defineSecret("SMTP_PASS")
// メール内リンクのURL。変える場合は Functions の環境変数 APP_URL を設定する
const DEFAULT_APP_URL = "https://nichiroku-bd2c1.web.app"

const PREFERENCES_DOC_ID = "preferences"
const STATE_DOC_ID = "notificationState"

const toDateOrNull = (value: unknown): Date | null =>
  value instanceof Timestamp ? value.toDate() : null

function taskFromData(raw: DocumentData): TaskLite {
  const recurrence = raw.recurrence as { frequency?: unknown } | null | undefined
  const frequency = recurrence?.frequency
  return {
    title: typeof raw.title === "string" ? raw.title : "",
    status: raw.status === "done" || raw.status === "in_progress" ? raw.status : "todo",
    dueDate: toDateOrNull(raw.dueDate),
    completedAt: toDateOrNull(raw.completedAt),
    recurrence:
      frequency === "daily" || frequency === "weekly" || frequency === "monthly" ? frequency : null,
  }
}

// 15分ごとに全ユーザーの設定を見て、条件を満たすリマインドだけをメールで送る
export const sendReminders = onSchedule(
  {
    schedule: "every 15 minutes",
    timeZone: DEFAULT_TIME_ZONE,
    region: "asia-northeast1",
    secrets: [SMTP_USER, SMTP_PASS],
    memory: "256MiB",
  },
  async () => {
    const db = getFirestore()
    const mailer = createGmailMailer(SMTP_USER.value(), SMTP_PASS.value())
    const appUrl = (process.env.APP_URL || DEFAULT_APP_URL).replace(/\/$/, "")
    const now = new Date()

    const preferenceDocs = (await db.collectionGroup("settings").get()).docs.filter(
      (doc) => doc.id === PREFERENCES_DOC_ID,
    )

    let sentCount = 0
    for (const prefDoc of preferenceDocs) {
      const userRef = prefDoc.ref.parent.parent
      if (!userRef) continue
      const uid = userRef.id
      const settings = reminderSettingsFromData(prefDoc.data().notifications)
      if (!hasAnyReminderEnabled(settings)) continue

      try {
        const timeZone = settings.timeZone || DEFAULT_TIME_ZONE
        const stateRef = userRef.collection("settings").doc(STATE_DOC_ID)
        const state = reminderStateFromData((await stateRef.get()).data())

        const todayKey = new Intl.DateTimeFormat("sv-SE", { timeZone }).format(now)
        const [reportSnap, tasksSnap] = await Promise.all([
          userRef.collection("reports").doc(todayKey).get(),
          userRef.collection("tasks").get(),
        ])

        const { messages, nextState } = decideReminders({
          settings,
          state,
          now,
          timeZone,
          reportSubmitted: reportSnap.data()?.status === "submitted",
          tasks: tasksSnap.docs.map((doc) => taskFromData(doc.data())),
          appUrl,
        })
        if (messages.length === 0) {
          if (JSON.stringify(nextState) !== JSON.stringify(state)) await stateRef.set(nextState, { merge: true })
          continue
        }

        const to = settings.email || (await getAuth().getUser(uid)).email
        if (!to) {
          logger.warn("送信先メールアドレスがありません", { uid })
          continue
        }
        for (const message of messages) {
          await mailer.send(to, message)
          sentCount += 1
          logger.info("リマインドを送信しました", { uid, kind: message.kind })
        }
        await stateRef.set(nextState, { merge: true })
      } catch (error) {
        logger.error("リマインド処理に失敗しました", { uid, error })
      }
    }
    logger.info("sendReminders 完了", { users: preferenceDocs.length, sent: sentCount })
  },
)
