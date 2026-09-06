import dayjs from "dayjs"
import { Link } from "react-router-dom"

import { StampBadge } from "@/components/ui/stamp-badge"
import { formatDuration } from "@/features/tasks/lib/formatters"
import { rotationForDate } from "@/features/reports/lib/calendar"
import { cn } from "@/lib/utils"
import type { Report } from "@/types"

const WEEKDAY_BY_INDEX = ["日", "月", "火", "水", "木", "金", "土"]

export function ReportCard({ report }: { report: Report }) {
  const date = dayjs(report.date)
  const weekday = WEEKDAY_BY_INDEX[date.day()]
  const includedDone = report.done.filter((d) => d.included)
  const totalMs = includedDone.reduce((sum, d) => sum + (d.totalDurationMs ?? 0), 0)
  const isSubmitted = report.status === "submitted"
  const excerpt =
    report.note.trim() ||
    report.sections.find((section) => section.text.trim())?.text.trim() ||
    "（所感は未入力です）"

  const labelClassName = isSubmitted
    ? "bg-accent-soft text-primary-deep"
    : "border border-input text-muted-foreground-soft"

  return (
    <Link to={`/reports/${report.id}`} className="block">
      {/* PC/タブレット */}
      <div className="hidden w-full items-center gap-3.5 border-b border-border px-2 py-[15px] md:flex">
        <StampBadge
          variant={isSubmitted ? "submitted" : "draft"}
          size={32}
          rotation={isSubmitted ? rotationForDate(date) : 0}
        />
        <div className="flex w-[280px] shrink-0 flex-col gap-1 lg:w-[330px]">
          <div className="flex items-end gap-2">
            <p className="font-serif text-base text-heading">{date.format("M月D日")}</p>
            <p className="text-xs text-muted-foreground">{weekday}曜日</p>
          </div>
          <p className="truncate text-[13px] text-muted-foreground">{excerpt}</p>
        </div>
        <span className="h-px flex-1 bg-border" />
        <div className="flex shrink-0 items-center gap-1.5 text-[13px]">
          <span className="text-muted-foreground">完了 {includedDone.length}件</span>
          <span className="text-muted-foreground-soft">・</span>
          <span className="font-mono text-muted-foreground">{formatDuration(totalMs)}</span>
        </div>
        <span className={cn("shrink-0 rounded-full px-3 py-[3px] text-xs", labelClassName)}>
          {isSubmitted ? "提出済" : "下書き"}
        </span>
      </div>

      {/* SP */}
      <div className="flex w-full items-start gap-3 border-b border-border px-1 py-4 md:hidden">
        <StampBadge
          variant={isSubmitted ? "submitted" : "draft"}
          size={30}
          rotation={isSubmitted ? rotationForDate(date) : 0}
          className="mt-1"
        />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex items-end justify-between gap-2">
            <div className="flex items-end gap-1.5">
              <p className="font-serif text-sm text-heading">{date.format("M月D日")}</p>
              <p className="text-[11px] text-muted-foreground">{weekday}曜日</p>
            </div>
            <span className={cn("shrink-0 rounded-full px-2.5 py-0.5 text-[10px]", labelClassName)}>
              {isSubmitted ? "提出済" : "下書き"}
            </span>
          </div>
          <p className="truncate text-xs text-muted-foreground">{excerpt}</p>
          <p className="text-[10px] text-muted-foreground-soft">
            完了 {includedDone.length}件 ・ <span className="font-mono">{formatDuration(totalMs)}</span>
          </p>
        </div>
      </div>
    </Link>
  )
}
