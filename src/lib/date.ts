import type { Dayjs } from "dayjs"

import type { WeekStart } from "@/types"

const WEEKDAY_LABELS_FROM_SUNDAY = ["日", "月", "火", "水", "木", "金", "土"]

// 設定「週の開始曜日」に応じた週の初日（0:00）
export function startOfWeek(date: Dayjs, weekStart: WeekStart = "monday"): Dayjs {
  const day = date.day()
  const offset = weekStart === "monday" ? (day + 6) % 7 : day
  return date.subtract(offset, "day").startOf("day")
}

export function weekdayLabels(weekStart: WeekStart = "monday"): string[] {
  if (weekStart === "sunday") return [...WEEKDAY_LABELS_FROM_SUNDAY]
  return [...WEEKDAY_LABELS_FROM_SUNDAY.slice(1), WEEKDAY_LABELS_FROM_SUNDAY[0]]
}
