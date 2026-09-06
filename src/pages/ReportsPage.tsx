import dayjs from "dayjs"
import { ChevronLeft, ChevronRight, X } from "lucide-react"
import { useState } from "react"
import { useNavigate } from "react-router-dom"

import { Button } from "@/components/ui/button"
import { EmptyState } from "@/components/ui/empty-state"
import { Skeleton } from "@/components/ui/skeleton"
import { ReportList } from "@/features/reports/components/ReportList"
import { SubmitCalendar } from "@/features/reports/components/SubmitCalendar"
import { useReports } from "@/features/reports/hooks/useReports"
import { useSettings } from "@/features/settings/hooks/useSettings"

export function ReportsPage() {
  const navigate = useNavigate()
  const { data, isLoading, error, retry } = useReports()
  const { settings } = useSettings()
  const [monthDate, setMonthDate] = useState(() => dayjs().startOf("month"))
  // カレンダーの日付で一覧を絞り込む（もう一度押すと解除）
  const [selectedDate, setSelectedDate] = useState<string | null>(null)

  const todayStr = dayjs().format("YYYY-MM-DD")
  const visibleReports = selectedDate ? data.filter((r) => r.id === selectedDate) : data
  const selectedLabel = selectedDate ? dayjs(selectedDate).format("M月D日") : null
  const isTodaySubmitted = data.some((r) => r.id === todayStr && r.status === "submitted")

  if (isLoading) {
    return (
      <div className="flex w-full flex-col gap-5 px-4 py-5 md:px-9 md:py-7">
        <Skeleton className="h-7 w-24" />
        <div className="grid w-full grid-cols-1 gap-5 md:grid-cols-[420px_1fr]">
          <Skeleton className="h-96 w-full rounded-lg" />
          <Skeleton className="h-96 w-full rounded-lg" />
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <EmptyState
        title="読み込みに失敗しました"
        description={error}
        action={
          <Button type="button" variant="outline" onClick={retry}>
            再試行
          </Button>
        }
      />
    )
  }

  return (
    <div className="flex w-full flex-col gap-5 px-4 py-5 md:px-9 md:py-7">
      <div className="flex items-center gap-3">
        <h1 className="font-serif text-xl text-heading md:text-[26px]">日報</h1>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setMonthDate((m) => m.subtract(1, "month"))}
            className="flex size-6 items-center justify-center text-muted-foreground-soft hover:text-foreground"
            aria-label="前の月"
          >
            <ChevronLeft className="size-4" />
          </button>
          <p className="text-sm text-foreground md:text-base">{monthDate.format("YYYY年M月")}</p>
          <button
            type="button"
            onClick={() => setMonthDate((m) => m.add(1, "month"))}
            className="flex size-6 items-center justify-center text-muted-foreground-soft hover:text-foreground"
            aria-label="次の月"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
        <span className="hidden h-px flex-1 bg-border md:block" />
        <Button
          type="button"
          onClick={() => navigate(`/reports/${todayStr}`)}
          className="ml-auto h-[42px] shrink-0 rounded-[6px] bg-primary px-5 text-sm font-medium text-primary-foreground hover:bg-primary/90 md:ml-0 md:h-[46px] md:px-6 md:text-[15px]"
        >
          {isTodaySubmitted ? "今日の日報を見る" : "今日の日報を書く"}
        </Button>
      </div>

      <div className="grid w-full grid-cols-1 gap-5 md:grid-cols-[420px_1fr]">
        <SubmitCalendar
          monthDate={monthDate}
          reports={data}
          weekStart={settings.display.weekStart}
          onSelectDate={(dateStr) => setSelectedDate((prev) => (prev === dateStr ? null : dateStr))}
        />
        <div className="flex min-w-0 flex-col gap-3">
          {selectedDate && (
            <div className="flex flex-wrap items-center gap-2 text-[13px] text-muted-foreground">
              <span>{selectedLabel} の日報</span>
              <button
                type="button"
                onClick={() => setSelectedDate(null)}
                className="flex items-center gap-1 rounded-full border border-input px-2.5 py-0.5 text-xs hover:bg-accent-soft"
              >
                <X className="size-3" />
                絞り込みを解除
              </button>
              {visibleReports.length === 0 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => navigate(`/reports/${selectedDate}`)}
                  className="ml-auto text-xs"
                >
                  この日の日報を書く
                </Button>
              )}
            </div>
          )}
          {selectedDate && visibleReports.length === 0 ? (
            <EmptyState
              title={`${selectedLabel}の日報はありません`}
              description="「この日の日報を書く」から、後からでも記録を残せます。"
            />
          ) : (
            <ReportList reports={visibleReports} />
          )}
        </div>
      </div>
    </div>
  )
}
