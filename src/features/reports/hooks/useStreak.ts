import dayjs from "dayjs"

import { useReports } from "@/features/reports/hooks/useReports"
import type { Report } from "@/types"

function isOnTimeSubmission(report: Report | undefined): boolean {
  if (!report || report.status !== "submitted" || !report.submittedAt) return false
  return dayjs(report.submittedAt).isSame(dayjs(report.date), "day")
}

export function useStreak() {
  const { data } = useReports()
  const today = dayjs().startOf("day")
  const findReport = (dateStr: string) => data.find((r) => r.id === dateStr)

  const isTodaySubmitted = isOnTimeSubmission(findReport(today.format("YYYY-MM-DD")))

  let cursor = isTodaySubmitted ? today : today.subtract(1, "day")
  let currentStreak = 0
  while (isOnTimeSubmission(findReport(cursor.format("YYYY-MM-DD")))) {
    currentStreak += 1
    cursor = cursor.subtract(1, "day")
  }

  return { currentStreak, isTodaySubmitted, nextStreak: currentStreak + (isTodaySubmitted ? 0 : 1) }
}
