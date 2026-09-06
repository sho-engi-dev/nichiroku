import { describe, expect, it } from "vitest"

import { groupTasksForBoard, groupTasksForSpList } from "@/features/tasks/lib/board"
import type { Task } from "@/types"

const now = new Date("2026-09-06T12:00:00")

function task(id: string, overrides: Partial<Task> = {}): Task {
  return {
    id,
    title: id,
    description: "",
    status: "todo",
    dueDate: null,
    completedAt: null,
    timerLogs: [],
    priority: null,
    tags: [],
    subtasks: [],
    recurrence: null,
    createdAt: new Date("2026-09-01T00:00:00"),
    updatedAt: new Date("2026-09-01T00:00:00"),
    ...overrides,
  }
}

const tasks = [
  task("overdue-old", { dueDate: new Date("2026-09-01T00:00:00") }),
  task("overdue-yesterday", { dueDate: new Date("2026-09-05T00:00:00") }),
  task("today", { dueDate: new Date("2026-09-06T00:00:00") }),
  task("tomorrow", { dueDate: new Date("2026-09-07T00:00:00") }),
  task("someday"),
  task("habit-missed", { dueDate: new Date("2026-09-04T00:00:00"), recurrence: { frequency: "daily", daysOfWeek: null } }),
  task("done-overdue", { status: "done", dueDate: new Date("2026-09-01T00:00:00"), completedAt: new Date("2026-09-06T09:00:00") }),
]

describe("groupTasksForBoard", () => {
  it("期限切れの未完了を古い順に分け、今日・今後・期限なしとは重複しない", () => {
    const groups = groupTasksForBoard(tasks, now)
    expect(groups.overdue.map((t) => t.id)).toEqual(["overdue-old", "overdue-yesterday"])
    expect(groups.todayActive.map((t) => t.id)).toEqual(["today", "habit-missed"])
    expect(groups.upcoming.map((t) => t.id)).toEqual(["tomorrow"])
    expect(groups.someday.map((t) => t.id)).toEqual(["someday"])
    expect(groups.doneToday.map((t) => t.id)).toEqual(["done-overdue"])
  })
})

describe("groupTasksForSpList", () => {
  it("期限切れグループが先頭に来る", () => {
    expect(groupTasksForSpList(tasks, now)[0].label).toBe("期限切れ")
  })
})
