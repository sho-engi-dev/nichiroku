import { describe, expect, it } from "vitest"

import { filterTasks, groupDoneByDate, sortTasks } from "@/features/tasks/lib/taskFilters"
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

const todayTask = task("today", { dueDate: new Date("2026-09-06T00:00:00") })
const overdueTask = task("overdue", { dueDate: new Date("2026-09-04T00:00:00"), createdAt: new Date("2026-08-30T00:00:00") })
const tomorrowTask = task("tomorrow", { dueDate: new Date("2026-09-07T00:00:00"), createdAt: new Date("2026-09-02T00:00:00") })
const somedayTask = task("someday", { createdAt: new Date("2026-09-03T00:00:00") })
const habitTask = task("habit", { recurrence: { frequency: "daily", daysOfWeek: null }, dueDate: new Date("2026-09-06T00:00:00") })
const doneToday = task("done-today", { status: "done", completedAt: new Date("2026-09-06T09:00:00") })
const doneYesterday = task("done-yesterday", { status: "done", completedAt: new Date("2026-09-05T20:00:00") })
const all = [todayTask, tomorrowTask, somedayTask, habitTask, doneToday, doneYesterday, overdueTask]

describe("filterTasks", () => {
  it("フィルタごとに該当タスクを返す", () => {
    expect(filterTasks(all, "all", now)).toHaveLength(7)
    expect(filterTasks(all, "today", now).map((t) => t.id)).toEqual(["today", "habit", "overdue"])
    expect(filterTasks(all, "upcoming", now).map((t) => t.id)).toEqual(["tomorrow"])
    expect(filterTasks(all, "habit", now).map((t) => t.id)).toEqual(["habit"])
    expect(filterTasks(all, "done", now).map((t) => t.id)).toEqual(["done-today", "done-yesterday"])
  })
})

describe("sortTasks", () => {
  it("期限順: 期限が近い順で、期限なしは最後", () => {
    expect(sortTasks([somedayTask, tomorrowTask, todayTask], "due").map((t) => t.id)).toEqual([
      "today",
      "tomorrow",
      "someday",
    ])
  })

  it("作成順: 新しく作った順", () => {
    expect(sortTasks([todayTask, tomorrowTask, somedayTask], "created").map((t) => t.id)).toEqual([
      "someday",
      "tomorrow",
      "today",
    ])
  })
})

describe("groupDoneByDate", () => {
  it("完了日ごとに新しい日から並べ、今日・昨日のラベルを付ける", () => {
    const groups = groupDoneByDate(all, now)
    expect(groups.map((g) => g.label)).toEqual(["今日", "昨日"])
    expect(groups[0].tasks.map((t) => t.id)).toEqual(["done-today"])
  })
})
