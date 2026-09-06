import dayjs from "dayjs"

import type { Task, TimerLog } from "@/types"

const RECURRENCE_LABEL: Record<NonNullable<Task["recurrence"]>["frequency"], string> = {
  daily: "毎日",
  weekly: "毎週",
  monthly: "毎月",
}

const PRIORITY_LABEL: Record<NonNullable<Task["priority"]>, string> = {
  high: "高",
  medium: "中",
  low: "低",
}

export type DueDateInfo = {
  label: string
  /** 今日または期限切れ（強調表示する） */
  isDueSoon: boolean
  isOverdue: boolean
  hasTime: boolean
}

export function formatDueDate(dueDate: Date | null, now: Date = new Date()): DueDateInfo {
  if (!dueDate) return { label: "—", isDueSoon: false, isOverdue: false, hasTime: false }
  const due = dayjs(dueDate)
  const today = dayjs(now)
  const hasTime = due.hour() !== 0 || due.minute() !== 0
  const time = hasTime ? ` ${due.format("HH:mm")}` : ""
  if (due.isSame(today, "day")) {
    return { label: `今日${time}`, isDueSoon: true, isOverdue: false, hasTime }
  }
  if (due.isBefore(today, "day")) {
    return { label: `${due.format("M/D")} 期限切れ`, isDueSoon: true, isOverdue: true, hasTime }
  }
  return { label: `${due.format("M/D")}${time}`, isDueSoon: false, isOverdue: false, hasTime }
}

export function formatDuration(ms: number) {
  const totalMinutes = Math.round(ms / 60_000)
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`
}

export function formatDurationHMS(ms: number) {
  const totalSeconds = Math.floor(ms / 1000)
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`
}

export function formatDurationJa(ms: number): string {
  const totalMinutes = Math.round(ms / 60_000)
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  if (hours === 0) return `${minutes}分`
  if (minutes === 0) return `${hours}時間`
  return `${hours}時間${minutes}分`
}

export function sumCompletedDurationMs(timerLogs: TimerLog[]) {
  return timerLogs.reduce((sum, log) => sum + (log.durationMs ?? 0), 0)
}

export function isTimerRunning(timerLogs: TimerLog[]) {
  return timerLogs.some((log) => log.endedAt === null)
}

export function buildTaskMetaSummary(task: Task, tagNameById: Map<string, string>) {
  const parts: string[] = []
  const tagNames = task.tags.map((id) => tagNameById.get(id)).filter((v): v is string => Boolean(v))
  if (tagNames.length > 0) parts.push(tagNames.join("/"))
  if (task.priority) parts.push(PRIORITY_LABEL[task.priority])
  if (task.subtasks.length > 0) {
    const done = task.subtasks.filter((s) => s.done).length
    parts.push(`サブタスク ${done}/${task.subtasks.length}`)
  }
  if (task.recurrence) parts.push(`繰り返し ${RECURRENCE_LABEL[task.recurrence.frequency]}`)
  return parts.join(" ・ ")
}
