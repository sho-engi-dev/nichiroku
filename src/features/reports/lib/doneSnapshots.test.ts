import { describe, expect, it } from "vitest"

import {
  areDoneSnapshotsEqual,
  buildDoneSnapshots,
  mergeDoneSnapshots,
} from "@/features/reports/lib/doneSnapshots"
import type { DoneTaskSnapshot, Task } from "@/types"

function makeTask(overrides: Partial<Task> & Pick<Task, "id" | "title">): Task {
  return {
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

describe("buildDoneSnapshots", () => {
  it("その日に完了したタスクだけを完了時刻順でスナップショットにする", () => {
    const tasks = [
      makeTask({
        id: "b",
        title: "後に完了",
        status: "done",
        completedAt: new Date("2026-09-06T18:00:00"),
        timerLogs: [
          {
            startedAt: new Date("2026-09-06T10:00:00"),
            endedAt: new Date("2026-09-06T10:42:15"),
            durationMs: 42 * 60_000 + 15_000,
          },
        ],
      }),
      makeTask({
        id: "a",
        title: "先に完了",
        status: "done",
        completedAt: new Date("2026-09-06T09:00:00"),
      }),
      makeTask({
        id: "c",
        title: "別の日に完了",
        status: "done",
        completedAt: new Date("2026-09-05T09:00:00"),
      }),
      makeTask({ id: "d", title: "未完了", status: "in_progress" }),
    ]

    const result = buildDoneSnapshots(tasks, "2026-09-06")

    expect(result.map((s) => s.taskId)).toEqual(["a", "b"])
    expect(result[0].totalDurationMs).toBeNull()
    expect(result[1].totalDurationMs).toBe(42 * 60_000 + 15_000)
    expect(result.every((s) => s.included)).toBe(true)
  })

  it("計測中のログは合計に含めない", () => {
    const tasks = [
      makeTask({
        id: "a",
        title: "計測中",
        status: "done",
        completedAt: new Date("2026-09-06T09:00:00"),
        timerLogs: [
          { startedAt: new Date("2026-09-06T08:00:00"), endedAt: null, durationMs: null },
          {
            startedAt: new Date("2026-09-06T07:00:00"),
            endedAt: new Date("2026-09-06T07:30:00"),
            durationMs: 30 * 60_000,
          },
        ],
      }),
    ]

    expect(buildDoneSnapshots(tasks, "2026-09-06")[0].totalDurationMs).toBe(30 * 60_000)
  })
})

describe("mergeDoneSnapshots", () => {
  const snap = (taskId: string, included = true): DoneTaskSnapshot => ({
    taskId,
    title: taskId,
    completedAt: new Date("2026-09-06T09:00:00"),
    totalDurationMs: null,
    included,
  })

  it("既存のチェック状態（included）を維持しつつ、最新の完了タスクに合わせる", () => {
    const existing = [snap("a", false), snap("removed")]
    const fresh = [snap("a"), snap("added")]

    const merged = mergeDoneSnapshots(existing, fresh)

    expect(merged.map((s) => s.taskId)).toEqual(["a", "added"])
    expect(merged[0].included).toBe(false)
    expect(merged[1].included).toBe(true)
  })
})

describe("areDoneSnapshotsEqual", () => {
  const base: DoneTaskSnapshot = {
    taskId: "a",
    title: "タスク",
    completedAt: new Date("2026-09-06T09:00:00"),
    totalDurationMs: 1000,
    included: true,
  }

  it("同じ内容なら true", () => {
    expect(areDoneSnapshotsEqual([base], [{ ...base, completedAt: new Date(base.completedAt) }])).toBe(true)
  })

  it("件数・タイトル・時間・included のどれかが違えば false", () => {
    expect(areDoneSnapshotsEqual([base], [])).toBe(false)
    expect(areDoneSnapshotsEqual([base], [{ ...base, title: "別名" }])).toBe(false)
    expect(areDoneSnapshotsEqual([base], [{ ...base, totalDurationMs: 2000 }])).toBe(false)
    expect(areDoneSnapshotsEqual([base], [{ ...base, included: false }])).toBe(false)
  })
})
