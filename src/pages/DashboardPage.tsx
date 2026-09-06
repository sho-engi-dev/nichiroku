import dayjs from "dayjs"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import { EmptyState } from "@/components/ui/empty-state"
import { Skeleton } from "@/components/ui/skeleton"
import { CarryoverCard } from "@/features/dashboard/components/CarryoverCard"
import { Onboarding } from "@/features/dashboard/components/Onboarding"
import { ReportPrompt } from "@/features/dashboard/components/ReportPrompt"
import { StatCards } from "@/features/dashboard/components/StatCards"
import { StatChart } from "@/features/dashboard/components/StatChart"
import { TodayTasks } from "@/features/dashboard/components/TodayTasks"
import { useDashboard } from "@/features/dashboard/hooks/useDashboard"
import { getDisplayName } from "@/features/auth/lib/displayName"
import { TaskModal } from "@/features/tasks/components/TaskModal"
import { useElapsedTime } from "@/features/tasks/hooks/useElapsedTime"
import { useTags } from "@/features/tasks/hooks/useTags"
import { useTasks } from "@/features/tasks/hooks/useTasks"
import { formatDuration } from "@/features/tasks/lib/formatters"
import { useReports } from "@/features/reports/hooks/useReports"
import { useAuth } from "@/hooks/useAuth"

const WEEKDAY_BY_INDEX = ["日", "月", "火", "水", "木", "金", "土"]

function greetingForHour(hour: number) {
  if (hour < 12) return "おはようございます"
  if (hour < 18) return "こんにちは"
  return "こんばんは"
}

export function DashboardPage() {
  const { user } = useAuth()
  const { addTask, toggleDone, toggleTimer, isLoading: tasksLoading, error: tasksError, retry: retryTasks } =
    useTasks()
  const { isLoading: reportsLoading, error: reportsError, retry: retryReports } = useReports()
  const { data: tags, addTag } = useTags()
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const {
    todayActiveTasks,
    todayDoneTasks,
    overdueTasks,
    habitTasks,
    habitStreaks,
    runningLog,
    todayWorkMs,
    yesterdayWorkMs,
    todayReport,
    yesterdayReport,
    currentStreak,
    isTodaySubmitted,
    last7Days,
    completedCountByDay,
    workMsByDay,
    completedCountPrevious7d,
    hasAnyTasks,
  } = useDashboard()

  const now = dayjs()
  const runningElapsedMs = useElapsedTime(runningLog?.startedAt ?? null)
  const dayLabels = last7Days.map((d) => WEEKDAY_BY_INDEX[d.day()])
  const totalCompleted7d = completedCountByDay.reduce((a, b) => a + b, 0)
  const totalWork7d = workMsByDay.reduce((a, b) => a + b, 0)
  const completedDiff = totalCompleted7d - completedCountPrevious7d
  const completedDiffLabel = completedDiff >= 0 ? `+${completedDiff}件` : `${completedDiff}件`

  if (tasksLoading || reportsLoading) {
    return (
      <div className="flex w-full flex-col gap-5 px-4 py-5 md:px-9 md:py-7">
        <Skeleton className="h-8 w-56" />
        <div className="grid w-full grid-cols-1 gap-4 md:grid-cols-3">
          <Skeleton className="h-24 w-full rounded-lg" />
          <Skeleton className="h-24 w-full rounded-lg" />
          <Skeleton className="h-24 w-full rounded-lg" />
        </div>
        <Skeleton className="h-64 w-full rounded-lg" />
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
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1">
          <p className="text-[13px] tracking-[1px] text-muted-foreground-soft">
            {now.format("YYYY年M月D日")} {WEEKDAY_BY_INDEX[now.day()]}曜日
          </p>
          <p className="font-serif text-2xl text-heading md:text-[28px]">
            {hasAnyTasks
              ? `${greetingForHour(now.hour())}、${getDisplayName(user)}さん。`
              : "ようこそ、日録へ。"}
          </p>
        </div>
        <span className="hidden h-px flex-1 bg-border md:block" />
        <Button
          type="button"
          onClick={() => setIsAddModalOpen(true)}
          variant="outline"
          className="h-[42px] shrink-0 rounded-[6px] border-input px-5 text-[15px] font-medium text-primary-deep"
        >
          ＋ タスクを追加
        </Button>
      </div>

      <StatCards
        doneCount={todayDoneTasks.length}
        totalCount={todayDoneTasks.length + todayActiveTasks.length}
        todayWorkMs={todayWorkMs}
        yesterdayWorkMs={yesterdayWorkMs}
        isTimerRunning={runningLog !== null}
        runningElapsedMs={runningElapsedMs}
        currentStreak={currentStreak}
        isTodaySubmitted={isTodaySubmitted}
      />

      {hasAnyTasks ? (
        <div className="grid w-full grid-cols-1 gap-5 md:grid-cols-[1fr_360px]">
          <TodayTasks
            tasks={todayActiveTasks}
            overdueTasks={overdueTasks}
            habitTasks={habitTasks}
            habitStreaks={habitStreaks}
            tags={tags}
            onToggleDone={toggleDone}
            onToggleTimer={toggleTimer}
            onQuickAdd={addTask}
            onCreateTag={addTag}
          />
          <div className="flex flex-col gap-4">
            <ReportPrompt report={todayReport} />
            <CarryoverCard yesterdayReport={yesterdayReport} />
          </div>
        </div>
      ) : (
        <Onboarding tags={tags} onQuickAdd={addTask} onCreateTag={addTag} />
      )}

      {hasAnyTasks && (
        <div className="grid w-full grid-cols-1 gap-5 md:grid-cols-2">
          <StatChart
            title="完了タスク数（7日間）"
            summary={`計 ${totalCompleted7d}件・先週 ${completedDiffLabel}`}
            labels={dayLabels}
            values={completedCountByDay}
          />
          <StatChart
            title="作業時間（7日間）"
            summary={`計 ${formatDuration(totalWork7d)}`}
            labels={dayLabels}
            values={workMsByDay.map((ms) => Math.round(ms / 60_000))}
            formatValue={(minutes) => formatDuration(minutes * 60_000)}
          />
        </div>
      )}

      <TaskModal
        open={isAddModalOpen}
        task={null}
        tags={tags}
        onOpenChange={setIsAddModalOpen}
        onCreate={addTask}
        onCreateTag={addTag}
      />
    </div>
  )
}
