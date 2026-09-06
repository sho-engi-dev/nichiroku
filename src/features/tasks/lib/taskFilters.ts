import dayjs from "dayjs"

import type { Task } from "@/types"

export type TaskFilter = "all" | "today" | "upcoming" | "habit" | "done"
export type TaskSort = "due" | "created"

export const TASK_FILTERS: { key: TaskFilter; label: string }[] = [
  { key: "all", label: "すべて" },
  { key: "today", label: "今日" },
  { key: "upcoming", label: "今後" },
  { key: "habit", label: "習慣" },
  { key: "done", label: "完了" },
]

export const TASK_SORTS: { key: TaskSort; label: string }[] = [
  { key: "due", label: "期限順" },
  { key: "created", label: "作成順" },
]

export function filterTasks(tasks: Task[], filter: TaskFilter, now: Date = new Date()): Task[] {
  const today = dayjs(now).startOf("day")
  switch (filter) {
    // 「今日」= 今日やるべきもの。期限切れの未完了も含める
    case "today":
      return tasks.filter(
        (t) => t.status !== "done" && t.dueDate !== null && !dayjs(t.dueDate).isAfter(today, "day"),
      )
    case "upcoming":
      return tasks.filter(
        (t) => t.status !== "done" && t.dueDate !== null && dayjs(t.dueDate).isAfter(today, "day"),
      )
    case "habit":
      return tasks.filter((t) => t.recurrence !== null)
    case "done":
      return tasks.filter((t) => t.status === "done")
    default:
      return tasks
  }
}

// 期限順: 期限が近い順（期限なしは最後）、同じ日なら新しく作った順。作成順: 新しい順
export function sortTasks(tasks: Task[], sort: TaskSort): Task[] {
  const byCreatedDesc = (a: Task, b: Task) => b.createdAt.getTime() - a.createdAt.getTime()
  if (sort === "created") return [...tasks].sort(byCreatedDesc)
  return [...tasks].sort((a, b) => {
    if (a.dueDate === null && b.dueDate === null) return byCreatedDesc(a, b)
    if (a.dueDate === null) return 1
    if (b.dueDate === null) return -1
    const diff = a.dueDate.getTime() - b.dueDate.getTime()
    return diff !== 0 ? diff : byCreatedDesc(a, b)
  })
}

export type DoneGroup = { dateStr: string; label: string; tasks: Task[] }

// 完了タスクを完了日ごとにまとめる（新しい日が先、完了時刻が新しい順）
export function groupDoneByDate(tasks: Task[], now: Date = new Date()): DoneGroup[] {
  const today = dayjs(now).startOf("day")
  const groups = new Map<string, Task[]>()
  for (const task of tasks) {
    if (task.status !== "done" || !task.completedAt) continue
    const key = dayjs(task.completedAt).format("YYYY-MM-DD")
    const list = groups.get(key) ?? []
    list.push(task)
    groups.set(key, list)
  }
  return [...groups.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([dateStr, list]) => {
      const date = dayjs(dateStr)
      const label = date.isSame(today, "day")
        ? "今日"
        : date.isSame(today.subtract(1, "day"), "day")
          ? "昨日"
          : date.format("M月D日")
      return {
        dateStr,
        label,
        tasks: [...list].sort(
          (a, b) => (b.completedAt?.getTime() ?? 0) - (a.completedAt?.getTime() ?? 0),
        ),
      }
    })
}
