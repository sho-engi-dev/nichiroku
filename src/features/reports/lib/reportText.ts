import dayjs from "dayjs"

import { sectionsForDisplay } from "@/features/reports/lib/templateSections"
import { formatDurationJa } from "@/features/tasks/lib/formatters"
import type { Report, ReportTemplate } from "@/types"

const WEEKDAY_BY_INDEX = ["日", "月", "火", "水", "木", "金", "土"]

// 日報を Slack やメールに貼れるプレーンテキストにする
export function buildReportText(report: Report, template: ReportTemplate): string {
  const date = dayjs(report.date)
  const lines: string[] = [`${date.format("YYYY/M/D")}（${WEEKDAY_BY_INDEX[date.day()]}）の日報`, ""]

  lines.push(`■ ${template.doneLabel}`)
  const included = report.done.filter((snap) => snap.included)
  if (included.length === 0 && !report.doneNote.trim()) {
    lines.push("（なし）")
  }
  for (const snap of included) {
    const duration = snap.totalDurationMs !== null ? `（${formatDurationJa(snap.totalDurationMs)}）` : ""
    lines.push(`・${snap.title}${duration}`)
  }
  if (report.doneNote.trim()) lines.push(report.doneNote.trim())

  for (const section of sectionsForDisplay(report, template)) {
    if (!section.text.trim()) continue
    lines.push("", `■ ${section.label}`, section.text.trim())
  }

  return lines.join("\n")
}
