import dayjs from "dayjs"

import { computeRange, isWithinRange, type AnalyticsPeriod } from "@/features/analytics/lib/range"
import { useReports } from "@/features/reports/hooks/useReports"
import { useSettings } from "@/features/settings/hooks/useSettings"
import { useTags } from "@/features/tasks/hooks/useTags"
import { useTasks } from "@/features/tasks/hooks/useTasks"
import { formatDurationJa } from "@/features/tasks/lib/formatters"
import type { Task } from "@/types"

export type TimeBucket = { name: string; ms: number }

function buildSummaryText(params: {
  completedCount: number
  completedDiff: number
  totalWorkMs: number
  tagBreakdown: TimeBucket[]
  reportsSubmitted: number
  daysInRange: number
}) {
  const { completedCount, completedDiff, totalWorkMs, tagBreakdown, reportsSubmitted, daysInRange } = params

  if (completedCount === 0 && totalWorkMs === 0) {
    return "この期間の記録はまだありません。タスクに取り組むと、ここに振り返りが表示されます。"
  }

  const diffText =
    completedDiff === 0
      ? "前の期間と同じ件数でした"
      : completedDiff > 0
        ? `前の期間より${completedDiff}件増えました`
        : `前の期間より${Math.abs(completedDiff)}件減りました`

  const totalTagMs = tagBreakdown.reduce((sum, t) => sum + t.ms, 0)
  const topTag = tagBreakdown[0]
  const topTagPct = topTag && totalTagMs > 0 ? Math.round((topTag.ms / totalTagMs) * 100) : 0
  const tagText = topTag ? `「${topTag.name}」に${topTagPct}%が集中しています。` : ""

  return `完了は${completedCount}件で、${diffText}。作業時間は合計${formatDurationJa(totalWorkMs)}。${tagText}日報は${daysInRange}日中${reportsSubmitted}日提出。`
}

export function useAnalytics(period: AnalyticsPeriod, customRange: { start: Date; end: Date } | null) {
  const { data: tasks } = useTasks()
  const { data: reports } = useReports()
  const { data: tags } = useTags()
  const { settings } = useSettings()
  const today = dayjs().startOf("day")

  const { start, end, label, previousStart, previousEnd } = computeRange(
    period,
    customRange,
    today,
    settings.display.weekStart,
  )

  const sumWorkMsInRange = (taskList: Task[], rangeStart = start, rangeEnd = end) =>
    taskList.reduce((sum, task) => {
      const taskMs = task.timerLogs.reduce((logSum, log) => {
        if (log.durationMs !== null && isWithinRange(log.startedAt, rangeStart, rangeEnd)) {
          return logSum + log.durationMs
        }
        return logSum
      }, 0)
      return sum + taskMs
    }, 0)

  const tasksInRange = tasks.filter((t) => isWithinRange(t.dueDate, start, end))
  const completedInRange = tasksInRange.filter((t) => t.status === "done")
  const completedCount = completedInRange.length
  const totalCount = tasksInRange.length
  const completionRate = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0

  const previousCompletedCount = tasks.filter(
    (t) => isWithinRange(t.dueDate, previousStart, previousEnd) && t.status === "done",
  ).length
  const completedDiff = completedCount - previousCompletedCount

  const totalWorkMs = sumWorkMsInRange(tasks)

  const tagMsMap = new Map<string, number>()
  for (const task of tasks) {
    const taskMs = task.timerLogs.reduce(
      (sum, log) => (log.durationMs !== null && isWithinRange(log.startedAt, start, end) ? sum + log.durationMs : sum),
      0,
    )
    if (taskMs === 0) continue
    const tagId = task.tags[0]
    const tagName = tagId ? (tags.find((t) => t.id === tagId)?.name ?? "その他") : "その他"
    tagMsMap.set(tagName, (tagMsMap.get(tagName) ?? 0) + taskMs)
  }
  const tagBreakdown: TimeBucket[] = [...tagMsMap.entries()]
    .map(([name, ms]) => ({ name, ms }))
    .sort((a, b) => b.ms - a.ms)

  const taskMsList: TimeBucket[] = tasks
    .map((task) => ({
      name: task.title,
      ms: task.timerLogs.reduce(
        (sum, log) => (log.durationMs !== null && isWithinRange(log.startedAt, start, end) ? sum + log.durationMs : sum),
        0,
      ),
    }))
    .filter((t) => t.ms > 0)
    .sort((a, b) => b.ms - a.ms)
  const topTasks = taskMsList.slice(0, 4)
  const restMs = taskMsList.slice(4).reduce((sum, t) => sum + t.ms, 0)
  const taskBreakdown: TimeBucket[] = restMs > 0 ? [...topTasks, { name: "その他", ms: restMs }] : topTasks

  const daysInRange = Math.max(end.diff(start, "day") + 1, 1)
  const reportsSubmittedCount = reports.filter(
    (r) => r.status === "submitted" && isWithinRange(r.date, start, end),
  ).length

  const summaryText = buildSummaryText({
    completedCount,
    completedDiff,
    totalWorkMs,
    tagBreakdown,
    reportsSubmitted: reportsSubmittedCount,
    daysInRange,
  })

  return {
    rangeLabel: label,
    completedCount,
    totalCount,
    completionRate,
    completedDiff,
    totalWorkMs,
    tagBreakdown,
    taskBreakdown,
    reportsSubmittedCount,
    daysInRange,
    summaryText,
  }
}
