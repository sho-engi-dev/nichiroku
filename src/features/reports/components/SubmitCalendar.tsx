import dayjs, { type Dayjs } from "dayjs"

import { StampBadge } from "@/components/ui/stamp-badge"
import { cn } from "@/lib/utils"
import {
  buildMonthGrid,
  computeSubmissionRate,
  getCalendarVariant,
  rotationForDate,
} from "@/features/reports/lib/calendar"
import { weekdayLabels } from "@/lib/date"
import type { Report, WeekStart } from "@/types"

type SubmitCalendarProps = {
  monthDate: Dayjs
  reports: Report[]
  weekStart?: WeekStart
  onSelectDate?: (dateStr: string) => void
}

export function SubmitCalendar({
  monthDate,
  reports,
  weekStart = "monday",
  onSelectDate,
}: SubmitCalendarProps) {
  const today = dayjs().startOf("day")
  const weeks = buildMonthGrid(monthDate, weekStart)
  const rate = computeSubmissionRate(monthDate, today, reports)

  return (
    <div className="flex w-full flex-col gap-3 rounded-[10px] border border-border bg-card px-4.5 py-4 shadow-[0px_2px_6px_0px_rgba(61,74,92,0.08)]">
      <div className="flex w-full items-center gap-2">
        <p className="text-sm text-muted-foreground">{monthDate.format("M月")}の提出記録</p>
        <span className="h-px flex-1 bg-border" />
        <p className="text-xs text-primary-deep">提出率 {rate}%</p>
      </div>

      <div className="flex gap-3">
        {weekdayLabels(weekStart).map((label) => (
          <div key={label} className="flex w-7 shrink-0 items-center justify-center">
            <span className="text-[11px] text-muted-foreground-soft">{label}</span>
          </div>
        ))}
      </div>

      {weeks.map((week, weekIndex) => (
        <div key={weekIndex} className="flex gap-3">
          {week.map((date, dayIndex) =>
            date ? (
              <button
                key={date.format("YYYY-MM-DD")}
                type="button"
                disabled={date.isAfter(today, "day")}
                onClick={() => onSelectDate?.(date.format("YYYY-MM-DD"))}
                aria-label={`${date.format("M月D日")}の日報`}
                className={cn(
                  "flex w-7 shrink-0 items-center justify-center",
                  date.isAfter(today, "day") ? "cursor-default" : "hover:opacity-80",
                )}
              >
                <StampBadge
                  variant={getCalendarVariant(date, today, reports)}
                  rotation={rotationForDate(date)}
                />
              </button>
            ) : (
              <div key={dayIndex} className="w-7 shrink-0" />
            ),
          )}
        </div>
      ))}

      <p className="pt-1 text-xs text-muted-foreground-soft">
        印が並ぶほど、記録は財産になります
      </p>
    </div>
  )
}
