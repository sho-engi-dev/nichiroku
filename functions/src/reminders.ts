import dayjs, { type Dayjs } from "dayjs"
import timezone from "dayjs/plugin/timezone"
import utc from "dayjs/plugin/utc"

import type { ReminderSettings, ReminderState } from "./settings"
import { buildDueReminder, buildHabitNudge, buildReportReminder, type EmailContent } from "./templates"

dayjs.extend(utc)
dayjs.extend(timezone)

export const WINDOW_MINUTES = 15
export const HABIT_NUDGE_TIME = "09:00"
export const HABIT_GAP_DAYS = 3

export type TaskLite = {
  title: string
  status: "todo" | "in_progress" | "done"
  dueDate: Date | null
  completedAt: Date | null
  recurrence: "daily" | "weekly" | "monthly" | null
}

export type ReminderContext = {
  settings: ReminderSettings
  state: ReminderState
  now: Date
  timeZone: string
  reportSubmitted: boolean
  tasks: TaskLite[]
  appUrl: string
}

export type ReminderKind = "report" | "due" | "habit"

export type ReminderMessage = EmailContent & { kind: ReminderKind }

export type ReminderDecision = {
  messages: ReminderMessage[]
  nextState: ReminderState
}

const DATE_KEY = "YYYY-MM-DD"

function parseTime(time: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time)
  if (!match) return null
  const hours = Number(match[1])
  const minutes = Number(match[2])
  if (hours > 23 || minutes > 59) return null
  return hours * 60 + minutes
}

// 現在時刻が「設定時刻から windowMinutes 未満」に入っているか。15分ごとの起動で1回だけ拾う
export function isInWindow(now: Dayjs, time: string, windowMinutes: number = WINDOW_MINUTES): boolean {
  const target = parseTime(time)
  if (target === null) return false
  const current = now.hour() * 60 + now.minute()
  return current >= target && current < target + windowMinutes
}

function formatDateLabel(day: Dayjs): string {
  const weekday = ["日", "月", "火", "水", "木", "金", "土"][day.day()]
  return `${day.format("M月D日")}（${weekday}）`
}

function dateKeyInZone(date: Date, timeZone: string): string {
  return dayjs(date).tz(timeZone).format(DATE_KEY)
}

// 習慣（daily の繰り返し）ごとの最終完了日。完了したことがない習慣は含めない
function lastDoneByHabit(tasks: TaskLite[], timeZone: string): Map<string, string> {
  const result = new Map<string, string>()
  for (const task of tasks) {
    if (task.recurrence !== "daily" || task.status !== "done" || !task.completedAt) continue
    const key = dateKeyInZone(task.completedAt, timeZone)
    const prev = result.get(task.title)
    if (!prev || key > prev) result.set(task.title, key)
  }
  return result
}

export function decideReminders(context: ReminderContext): ReminderDecision {
  const { settings, state, timeZone, reportSubmitted, tasks, appUrl } = context
  const now = dayjs(context.now).tz(timeZone)
  const todayKey = now.format(DATE_KEY)
  const tomorrow = now.add(1, "day")
  const tomorrowKey = tomorrow.format(DATE_KEY)

  const messages: ReminderMessage[] = []
  const nextState: ReminderState = {
    ...state,
    habitNudgeSentFor: { ...state.habitNudgeSentFor },
  }

  if (
    settings.reportReminderEnabled &&
    state.reportSentFor !== todayKey &&
    isInWindow(now, settings.reportReminderTime) &&
    !reportSubmitted
  ) {
    const completedCount = tasks.filter(
      (task) =>
        task.status === "done" &&
        task.completedAt !== null &&
        dateKeyInZone(task.completedAt, timeZone) === todayKey,
    ).length
    messages.push({
      kind: "report",
      ...buildReportReminder({
        dateLabel: formatDateLabel(now),
        completedCount,
        url: `${appUrl}/reports/${todayKey}`,
      }),
    })
    nextState.reportSentFor = todayKey
  }

  if (
    settings.dueReminderEnabled &&
    state.dueSentFor !== todayKey &&
    isInWindow(now, settings.dueReminderTime)
  ) {
    const dueTomorrow = tasks.filter(
      (task) =>
        task.status !== "done" &&
        task.dueDate !== null &&
        dateKeyInZone(task.dueDate, timeZone) === tomorrowKey,
    )
    if (dueTomorrow.length > 0) {
      messages.push({
        kind: "due",
        ...buildDueReminder({
          tomorrowLabel: formatDateLabel(tomorrow),
          taskTitles: dueTomorrow.map((task) => task.title),
          url: `${appUrl}/tasks`,
        }),
      })
    }
    // 該当タスクが無い日も「判定済み」にして、同じ日に何度も見に行かない
    nextState.dueSentFor = todayKey
  }

  if (settings.habitNudgeEnabled && isInWindow(now, HABIT_NUDGE_TIME)) {
    const habits: { title: string; gapDays: number }[] = []
    for (const [title, lastDoneKey] of lastDoneByHabit(tasks, timeZone)) {
      const gapDays = now.startOf("day").diff(dayjs.tz(lastDoneKey, timeZone), "day")
      if (gapDays < HABIT_GAP_DAYS) continue
      const sentFor = state.habitNudgeSentFor[title]
      if (sentFor && now.startOf("day").diff(dayjs.tz(sentFor, timeZone), "day") < HABIT_GAP_DAYS) continue
      habits.push({ title, gapDays })
      nextState.habitNudgeSentFor[title] = todayKey
    }
    if (habits.length > 0) {
      messages.push({ kind: "habit", ...buildHabitNudge({ habits, url: `${appUrl}/` }) })
    }
  }

  return { messages, nextState }
}
