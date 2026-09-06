import type { Dayjs } from "dayjs"

import type { StampVariant } from "@/components/ui/stamp-badge"
import type { Report, WeekStart } from "@/types"

const ROTATIONS = [8, -5, 4, -7, 6, 5, -3]

export function rotationForDate(date: Dayjs): number {
  return ROTATIONS[date.date() % ROTATIONS.length]
}

export function buildMonthGrid(monthDate: Dayjs, weekStart: WeekStart = "monday"): (Dayjs | null)[][] {
  const startOfMonth = monthDate.startOf("month")
  const daysInMonth = monthDate.daysInMonth()
  const firstDay = startOfMonth.day()
  const startWeekday = weekStart === "monday" ? (firstDay + 6) % 7 : firstDay

  const cells: (Dayjs | null)[] = []
  for (let i = 0; i < startWeekday; i++) cells.push(null)
  for (let day = 1; day <= daysInMonth; day++) cells.push(startOfMonth.date(day))
  while (cells.length % 7 !== 0) cells.push(null)

  const weeks: (Dayjs | null)[][] = []
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7))
  return weeks
}

export function getCalendarVariant(date: Dayjs, today: Dayjs, reports: Report[]): StampVariant {
  if (date.isAfter(today, "day")) return "future"
  const report = reports.find((r) => r.id === date.format("YYYY-MM-DD"))
  if (date.isSame(today, "day")) {
    return report?.status === "submitted" ? "submitted" : "today"
  }
  return report?.status === "submitted" ? "submitted" : "missed"
}

export function computeSubmissionRate(monthDate: Dayjs, today: Dayjs, reports: Report[]): number {
  const startOfMonth = monthDate.startOf("month")
  const lastRelevantDay = monthDate.isSame(today, "month") ? today : monthDate.endOf("month")
  if (lastRelevantDay.isBefore(startOfMonth, "day")) return 0

  const elapsedDays = lastRelevantDay.diff(startOfMonth, "day") + 1
  let submitted = 0
  for (let i = 0; i < elapsedDays; i++) {
    const date = startOfMonth.add(i, "day")
    const report = reports.find((r) => r.id === date.format("YYYY-MM-DD"))
    if (report?.status === "submitted") submitted += 1
  }
  return Math.round((submitted / elapsedDays) * 100)
}
