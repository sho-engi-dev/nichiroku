import dayjs from "dayjs"

import { buildHabitStreak } from "@/features/dashboard/lib/habits"
import { useReports } from "@/features/reports/hooks/useReports"
import { useStreak } from "@/features/reports/hooks/useStreak"
import { useTasks } from "@/features/tasks/hooks/useTasks"
import type { Task } from "@/types"

function sumLogsOnDay(tasks: Task[], day: dayjs.Dayjs): number {
  return tasks.reduce((sum, task) => {
    const taskMs = task.timerLogs.reduce((logSum, log) => {
      if (log.durationMs !== null && dayjs(log.startedAt).isSame(day, "day")) {
        return logSum + log.durationMs
      }
      return logSum
    }, 0)
    return sum + taskMs
  }, 0)
}

export function useDashboard() {
  const { data: tasks } = useTasks()
  const { getReport } = useReports()
  const { currentStreak, isTodaySubmitted } = useStreak()

  const today = dayjs().startOf("day")
  const yesterday = today.subtract(1, "day")

  const isDailyHabit = (t: Task) => t.recurrence?.frequency === "daily"
  const todayTasks = tasks.filter(
    (t) => t.dueDate && dayjs(t.dueDate).isSame(today, "day") && !isDailyHabit(t),
  )
  const todayDoneTasks = todayTasks.filter((t) => t.status === "done")
  const todayActiveTasks = todayTasks.filter((t) => t.status !== "done")

  // 期限を過ぎた未完了（習慣は除く）。古い順
  const overdueTasks = tasks
    .filter((t) => t.status !== "done" && t.dueDate && dayjs(t.dueDate).isBefore(today, "day") && !isDailyHabit(t))
    .sort((a, b) => (a.dueDate?.getTime() ?? 0) - (b.dueDate?.getTime() ?? 0))

  // 習慣: 今日の分（完了済みも含む）と、サボって日付が過ぎたままの未完了
  const habitTasks = tasks.filter(
    (t) =>
      isDailyHabit(t) &&
      t.dueDate !== null &&
      (dayjs(t.dueDate).isSame(today, "day") ||
        (t.status !== "done" && dayjs(t.dueDate).isBefore(today, "day"))),
  )
  const habitStreaks = habitTasks.map((habit) => buildHabitStreak(habit, tasks, today.toDate()))

  const runningTask = tasks.find((t) => t.timerLogs.some((log) => log.endedAt === null)) ?? null
  const runningLog = runningTask?.timerLogs.find((log) => log.endedAt === null) ?? null

  const todayWorkMs = sumLogsOnDay(tasks, today)
  const yesterdayWorkMs = sumLogsOnDay(tasks, yesterday)

  const todayReport = getReport(today.format("YYYY-MM-DD"))
  const yesterdayReport = getReport(yesterday.format("YYYY-MM-DD"))

  const last7Days = Array.from({ length: 7 }, (_, i) => today.subtract(6 - i, "day"))
  const completedCountByDay = last7Days.map(
    (day) => tasks.filter((t) => t.completedAt && dayjs(t.completedAt).isSame(day, "day")).length,
  )
  const workMsByDay = last7Days.map((day) => sumLogsOnDay(tasks, day))

  const previous7Days = Array.from({ length: 7 }, (_, i) => today.subtract(13 - i, "day"))
  const completedCountPrevious7d = previous7Days.reduce(
    (sum, day) => sum + tasks.filter((t) => t.completedAt && dayjs(t.completedAt).isSame(day, "day")).length,
    0,
  )

  return {
    todayActiveTasks,
    todayDoneTasks,
    overdueTasks,
    habitTasks,
    habitStreaks,
    runningTask,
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
    hasAnyTasks: tasks.length > 0,
  }
}
