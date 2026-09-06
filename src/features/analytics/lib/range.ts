import dayjs, { type Dayjs } from "dayjs"

import { startOfWeek } from "@/lib/date"
import type { WeekStart } from "@/types"

export type AnalyticsPeriod = "week" | "month" | "custom"

export type DateRange = {
  start: Dayjs
  end: Dayjs
  label: string
  previousStart: Dayjs
  previousEnd: Dayjs
}

export function computeRange(
  period: AnalyticsPeriod,
  customRange: { start: Date; end: Date } | null,
  today: Dayjs,
  weekStart: WeekStart = "monday",
): DateRange {
  if (period === "custom" && customRange) {
    const start = dayjs(customRange.start).startOf("day")
    const end = dayjs(customRange.end).startOf("day")
    const days = Math.max(end.diff(start, "day") + 1, 1)
    return {
      start,
      end,
      label: `${start.format("YYYY年M月D日")}〜${end.format("M月D日")}`,
      previousStart: start.subtract(days, "day"),
      previousEnd: start.subtract(1, "day"),
    }
  }

  if (period === "month") {
    const start = today.startOf("month")
    const end = today.endOf("month").startOf("day")
    return {
      start,
      end,
      label: start.format("YYYY年M月"),
      previousStart: start.subtract(1, "month").startOf("month"),
      previousEnd: start.subtract(1, "month").endOf("month").startOf("day"),
    }
  }

  const start = startOfWeek(today, weekStart)
  const end = start.add(6, "day")
  return {
    start,
    end,
    label: `${start.format("YYYY年M月D日")}〜${end.format("M月D日")}`,
    previousStart: start.subtract(7, "day"),
    previousEnd: start.subtract(1, "day"),
  }
}

export function isWithinRange(date: Date | null, start: Dayjs, end: Dayjs): boolean {
  if (!date) return false
  const value = dayjs(date).format("YYYY-MM-DD")
  return value >= start.format("YYYY-MM-DD") && value <= end.format("YYYY-MM-DD")
}
