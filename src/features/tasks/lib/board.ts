import dayjs from "dayjs"

import type { Task } from "@/types"

export type BoardColumnKey = "today" | "upcoming" | "someday"

const BOARD_COLUMN_KEYS: readonly BoardColumnKey[] = ["today", "upcoming", "someday"]

export function isBoardColumnKey(value: unknown): value is BoardColumnKey {
  return typeof value === "string" && BOARD_COLUMN_KEYS.some((key) => key === value)
}

export function groupTasksForBoard(tasks: Task[], now: Date = new Date()) {
  const today = dayjs(now).startOf("day")

  const isDailyHabit = (t: Task) => t.recurrence?.frequency === "daily"
  const isPastDue = (t: Task) => t.dueDate !== null && dayjs(t.dueDate).isBefore(today, "day")

  // 期限を過ぎた未完了。今日列の先頭に出して、忘れないようにする。
  // 毎日の習慣は「今日やるもの」として今日列に入れる（サボった日があっても期限切れ扱いにしない）
  const overdue = tasks
    .filter((t) => t.status !== "done" && isPastDue(t) && !isDailyHabit(t))
    .sort((a, b) => (a.dueDate?.getTime() ?? 0) - (b.dueDate?.getTime() ?? 0))
  const todayActive = tasks.filter(
    (t) =>
      t.status !== "done" &&
      t.dueDate !== null &&
      (dayjs(t.dueDate).isSame(today, "day") || (isDailyHabit(t) && isPastDue(t))),
  )
  const doneToday = tasks.filter(
    (t) => t.status === "done" && t.completedAt && dayjs(t.completedAt).isSame(today, "day"),
  )
  const upcoming = tasks.filter(
    (t) => t.status !== "done" && t.dueDate && dayjs(t.dueDate).isAfter(today, "day"),
  )
  const someday = tasks.filter((t) => t.status !== "done" && !t.dueDate)

  return { overdue, todayActive, doneToday, upcoming, someday }
}

export function groupTasksForSpList(tasks: Task[], now: Date = new Date()) {
  const { overdue, todayActive, doneToday, upcoming, someday } = groupTasksForBoard(tasks, now)
  const today = dayjs(now).startOf("day")
  const doneEarlier = tasks.filter(
    (t) => t.status === "done" && (!t.completedAt || !dayjs(t.completedAt).isSame(today, "day")),
  )
  return [
    { key: "overdue", label: "期限切れ", tasks: overdue },
    { key: "today", label: "今日", tasks: todayActive },
    { key: "upcoming", label: "明日以降", tasks: upcoming },
    { key: "someday", label: "期限なし", tasks: someday },
    { key: "done", label: "今日完了 → 日報の下書きへ", tasks: doneToday },
    { key: "done-earlier", label: "完了済み", tasks: doneEarlier },
  ].filter((group) => group.tasks.length > 0)
}
