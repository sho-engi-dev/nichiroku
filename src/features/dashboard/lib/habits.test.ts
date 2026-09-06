import { describe, expect, it } from "vitest"

import { buildHabitStreak } from "@/features/dashboard/lib/habits"
import type { Task } from "@/types"

const today = new Date("2026-09-06T00:00:00")

function habit(id: string, completedAt: Date | null, title = "英語"): Task {
  return {
    id,
    title,
    description: "",
    status: completedAt ? "done" : "todo",
    dueDate: completedAt ?? today,
    completedAt,
    timerLogs: [],
    priority: null,
    tags: [],
    subtasks: [],
    recurrence: { frequency: "daily", daysOfWeek: null },
    createdAt: new Date("2026-08-01T00:00:00"),
    updatedAt: new Date("2026-08-01T00:00:00"),
  }
}

describe("buildHabitStreak", () => {
  it("同じタイトルの daily タスクの完了日から直近7日のドットを作る", () => {
    const tasks = [
      habit("h-today", null),
      habit("h-1", new Date("2026-09-05T20:00:00")),
      habit("h-2", new Date("2026-09-04T20:00:00")),
      habit("h-4", new Date("2026-09-02T20:00:00")),
      habit("other", new Date("2026-09-03T20:00:00"), "ストレッチ"),
    ]

    const info = buildHabitStreak(tasks[0], tasks, today)

    expect(info.taskId).toBe("h-today")
    // 8/31, 9/1, 9/2, 9/3, 9/4, 9/5, 9/6
    expect(info.last7Days).toEqual([false, false, true, false, true, true, false])
    expect(info.streakLabel).toBe("2日連続")
  })

  it("今日も完了していれば今日を含めて数える", () => {
    const tasks = [
      habit("h-today", new Date("2026-09-06T08:00:00")),
      habit("h-1", new Date("2026-09-05T20:00:00")),
    ]
    const info = buildHabitStreak(tasks[0], tasks, today)
    expect(info.last7Days.at(-1)).toBe(true)
    expect(info.streakLabel).toBe("2日連続")
  })

  it("途切れているときは休んだ日数を表示する", () => {
    const tasks = [habit("h-today", null), habit("h-3", new Date("2026-09-03T20:00:00"))]
    const info = buildHabitStreak(tasks[0], tasks, today)
    expect(info.streakLabel).toBe("2日お休み")
  })

  it("記録がなければラベルは空", () => {
    const tasks = [habit("h-today", null)]
    expect(buildHabitStreak(tasks[0], tasks, today).streakLabel).toBe("")
  })
})
