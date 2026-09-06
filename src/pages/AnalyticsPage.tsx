import dayjs from "dayjs"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import { EmptyState } from "@/components/ui/empty-state"
import { Skeleton } from "@/components/ui/skeleton"
import { CompletionChart } from "@/features/analytics/components/CompletionChart"
import { PeriodTabs } from "@/features/analytics/components/PeriodTabs"
import { TagTimeChart } from "@/features/analytics/components/TagTimeChart"
import { TaskTimeChart } from "@/features/analytics/components/TaskTimeChart"
import { WeeklySummary } from "@/features/analytics/components/WeeklySummary"
import { useAnalytics } from "@/features/analytics/hooks/useAnalytics"
import type { AnalyticsPeriod } from "@/features/analytics/lib/range"
import { useReports } from "@/features/reports/hooks/useReports"
import { useTasks } from "@/features/tasks/hooks/useTasks"

const PERIOD_TITLE: Record<AnalyticsPeriod, string> = {
  week: "今週のまとめ",
  month: "今月のまとめ",
  custom: "この期間のまとめ",
}

export function AnalyticsPage() {
  const [period, setPeriod] = useState<AnalyticsPeriod>("week")
  const [customRange, setCustomRange] = useState<{ start: Date; end: Date } | null>(null)

  const { isLoading: tasksLoading, error: tasksError, retry: retryTasks } = useTasks()
  const { isLoading: reportsLoading, error: reportsError, retry: retryReports } = useReports()

  const {
    rangeLabel,
    completedCount,
    totalCount,
    completionRate,
    completedDiff,
    tagBreakdown,
    taskBreakdown,
    summaryText,
  } = useAnalytics(period, customRange)

  const diffPrefix = period === "week" ? "先週" : period === "month" ? "前月" : "前の期間"
  const diffLabel = `${diffPrefix} ${completedDiff >= 0 ? "+" : ""}${completedDiff}件`

  if (tasksLoading || reportsLoading) {
    return (
      <div className="flex w-full flex-col gap-5 px-4 py-5 md:px-9 md:py-7">
        <Skeleton className="h-7 w-32" />
        <Skeleton className="h-24 w-full rounded-lg" />
        <div className="grid w-full grid-cols-1 gap-5 lg:grid-cols-3">
          <Skeleton className="h-64 w-full rounded-lg" />
          <Skeleton className="h-64 w-full rounded-lg" />
          <Skeleton className="h-64 w-full rounded-lg" />
        </div>
      </div>
    )
  }

  if (tasksError || reportsError) {
    return (
      <EmptyState
        title="読み込みに失敗しました"
        description={tasksError ?? reportsError ?? undefined}
        action={
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              if (tasksError) retryTasks()
              if (reportsError) retryReports()
            }}
          >
            再試行
          </Button>
        }
      />
    )
  }

  return (
    <div className="flex w-full flex-col gap-5 px-4 py-5 md:px-9 md:py-7">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-serif text-xl text-heading md:text-[26px]">ふりかえり</h1>
        <p className="text-[13px] text-muted-foreground">{rangeLabel}</p>
        <span className="hidden h-px flex-1 bg-border md:block" />
        <PeriodTabs value={period} onChange={setPeriod} />
      </div>

      {period === "custom" && (
        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="date"
            className="rounded-md border border-input bg-card px-3 py-1.5 text-sm text-foreground outline-none"
            value={customRange ? dayjs(customRange.start).format("YYYY-MM-DD") : ""}
            onChange={(event) => {
              const start = event.target.value ? dayjs(event.target.value).toDate() : new Date()
              setCustomRange((prev) => ({ start, end: prev?.end ?? start }))
            }}
          />
          <span className="text-sm text-muted-foreground-soft">〜</span>
          <input
            type="date"
            className="rounded-md border border-input bg-card px-3 py-1.5 text-sm text-foreground outline-none"
            value={customRange ? dayjs(customRange.end).format("YYYY-MM-DD") : ""}
            onChange={(event) => {
              const end = event.target.value ? dayjs(event.target.value).toDate() : new Date()
              setCustomRange((prev) => ({ start: prev?.start ?? end, end }))
            }}
          />
        </div>
      )}

      <WeeklySummary title={PERIOD_TITLE[period]} text={summaryText} />

      <div className="grid w-full grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <CompletionChart
          completionRate={completionRate}
          completedCount={completedCount}
          totalCount={totalCount}
          diffLabel={diffLabel}
        />
        <TagTimeChart breakdown={tagBreakdown} />
        <TaskTimeChart breakdown={taskBreakdown} />
      </div>
    </div>
  )
}
