import dayjs, { type Dayjs } from "dayjs"

import type { HabitStreakInfo, Task } from "@/types"

const WINDOW_DAYS = 7
const MAX_REST_DAYS = 99

const toKey = (day: Dayjs) => day.format("YYYY-MM-DD")

// 「習慣」= recurrence が daily のタスク。完了するたびに翌日分が作られるため、
// 同じタイトルの daily タスクの完了日を履歴として扱う。
function collectDoneDays(habit: Task, tasks: Task[]): Set<string> {
  const days = new Set<string>()
  for (const task of tasks) {
    if (task.recurrence?.frequency !== "daily" || task.title !== habit.title) continue
    if (task.status !== "done" || !task.completedAt) continue
    days.add(toKey(dayjs(task.completedAt)))
  }
  return days
}

export function buildHabitStreak(habit: Task, tasks: Task[], now: Date = new Date()): HabitStreakInfo {
  const today = dayjs(now).startOf("day")
  const doneDays = collectDoneDays(habit, tasks)

  const last7Days = Array.from({ length: WINDOW_DAYS }, (_, i) =>
    doneDays.has(toKey(today.subtract(WINDOW_DAYS - 1 - i, "day"))),
  )

  let cursor = doneDays.has(toKey(today)) ? today : today.subtract(1, "day")
  let streak = 0
  while (doneDays.has(toKey(cursor))) {
    streak += 1
    cursor = cursor.subtract(1, "day")
  }
  if (streak > 0) return { taskId: habit.id, last7Days, streakLabel: `${streak}日連続` }
  if (doneDays.size === 0) return { taskId: habit.id, last7Days, streakLabel: "" }

  let restDays = 0
  cursor = today.subtract(1, "day")
  while (!doneDays.has(toKey(cursor)) && restDays < MAX_REST_DAYS) {
    restDays += 1
    cursor = cursor.subtract(1, "day")
  }
  return { taskId: habit.id, last7Days, streakLabel: `${restDays}日お休み` }
}
