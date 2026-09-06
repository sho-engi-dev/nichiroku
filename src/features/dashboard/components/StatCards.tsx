import dayjs from "dayjs"

import { Progress } from "@/components/ui/progress"
import { StampBadge } from "@/components/ui/stamp-badge"
import { rotationForDate } from "@/features/reports/lib/calendar"
import { formatDuration, formatDurationHMS } from "@/features/tasks/lib/formatters"

type StatCardsProps = {
  doneCount: number
  totalCount: number
  todayWorkMs: number
  yesterdayWorkMs: number
  isTimerRunning: boolean
  runningElapsedMs: number
  currentStreak: number
  isTodaySubmitted: boolean
}

function ProgressMessage({ doneCount, totalCount }: { doneCount: number; totalCount: number }) {
  if (totalCount === 0) return "今日のタスクはまだありません"
  if (doneCount === 0) return "さあ、はじめましょう"
  if (doneCount === totalCount) return "今日のタスクは完了しました"
  return `${doneCount}件完了。良いペースです`
}

export function StatCards({
  doneCount,
  totalCount,
  todayWorkMs,
  yesterdayWorkMs,
  isTimerRunning,
  runningElapsedMs,
  currentStreak,
  isTodaySubmitted,
}: StatCardsProps) {
  const progressPercent = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0
  const today = dayjs().startOf("day")
  // 連続日数には今日（提出済みなら）も含まれるので、過去分の印はその分を除く
  const pastStreakDays = Math.min(isTodaySubmitted ? currentStreak - 1 : currentStreak, 6)
  const streakStamps = Array.from({ length: Math.max(pastStreakDays, 0) }, (_, i) =>
    today.subtract(pastStreakDays - i, "day"),
  )

  return (
    <div className="grid w-full grid-cols-1 gap-4 md:grid-cols-3">
      <div className="flex w-full flex-col gap-3 rounded-[10px] border border-border bg-card px-5 py-4 shadow-[0px_2px_6px_0px_rgba(61,74,92,0.08)]">
        <div className="flex items-end gap-1.5">
          <p className="text-[13px] text-muted-foreground">今日の進み具合</p>
          <span className="h-px flex-1 bg-border" />
          <p className="flex items-end gap-0.5">
            <span className="font-mono text-2xl font-medium text-heading">{doneCount}</span>
            <span className="text-[13px] text-muted-foreground">/ {totalCount} 件</span>
          </p>
        </div>
        <Progress value={progressPercent} className="h-[9px] bg-accent-soft [&>div]:bg-primary" />
        <p className="text-xs text-muted-foreground-soft">
          <ProgressMessage doneCount={doneCount} totalCount={totalCount} />
        </p>
      </div>

      <div className="flex w-full flex-col gap-3 rounded-[10px] border border-border bg-card px-5 py-4 shadow-[0px_2px_6px_0px_rgba(61,74,92,0.08)]">
        <div className="flex items-end gap-1.5">
          <p className="text-[13px] text-muted-foreground">今日の作業時間</p>
          <span className="h-px flex-1 bg-border" />
          <span className="font-mono text-2xl font-medium text-primary-deep">
            {formatDuration(todayWorkMs + runningElapsedMs)}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          {isTimerRunning ? (
            <>
              <span className="text-xs font-medium text-primary-deep">計測中</span>
              <span className="font-mono text-[13px] text-primary-deep">
                {formatDurationHMS(runningElapsedMs)}
              </span>
            </>
          ) : (
            <span className="text-xs text-muted-foreground-soft">計測中のタスクはありません</span>
          )}
          <span className="h-px flex-1 bg-border" />
          <span className="font-mono text-xs text-muted-foreground-soft">
            昨日 {formatDuration(yesterdayWorkMs)}
          </span>
        </div>
      </div>

      <div className="flex w-full flex-col gap-2.5 rounded-[10px] border border-border bg-card px-5 py-4 shadow-[0px_2px_6px_0px_rgba(61,74,92,0.08)]">
        <div className="flex items-end gap-1.5">
          <p className="text-[13px] text-muted-foreground">日報の連続提出</p>
          <span className="h-px flex-1 bg-border" />
          <p className="flex items-end gap-0.5 text-stamp">
            <span className="font-mono text-2xl font-medium">{currentStreak}</span>
            <span className="text-[13px]">日</span>
          </p>
        </div>
        <div className="flex items-start gap-2">
          {streakStamps.map((date) => (
            <StampBadge key={date.format("YYYY-MM-DD")} variant="submitted" rotation={rotationForDate(date)} />
          ))}
          <StampBadge variant={isTodaySubmitted ? "submitted" : "today"} rotation={rotationForDate(today)} />
        </div>
      </div>
    </div>
  )
}
