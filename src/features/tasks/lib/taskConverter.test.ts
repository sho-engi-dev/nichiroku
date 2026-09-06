import { Timestamp } from "firebase/firestore"
import { describe, expect, it } from "vitest"

import {
  taskFromFirestore,
  taskToCreatePayload,
  taskToUpdatePayload,
} from "@/features/tasks/lib/taskConverter"

describe("taskFromFirestore", () => {
  it("Firestoreのドキュメントデータを Task に変換する", () => {
    const now = Timestamp.fromDate(new Date("2026-08-03T00:00:00.000Z"))
    const raw = {
      title: "資料作成",
      description: "",
      status: "todo",
      dueDate: now,
      completedAt: null,
      timerLogs: [{ startedAt: now, endedAt: null, durationMs: null }],
      priority: "high",
      tags: ["tag-work"],
      subtasks: [],
      recurrence: null,
      createdAt: now,
      updatedAt: now,
    }

    const task = taskFromFirestore("task-1", raw)

    expect(task.id).toBe("task-1")
    expect(task.title).toBe("資料作成")
    expect(task.dueDate).toEqual(new Date("2026-08-03T00:00:00.000Z"))
    expect(task.completedAt).toBeNull()
    expect(task.timerLogs).toHaveLength(1)
    expect(task.timerLogs[0].startedAt).toEqual(new Date("2026-08-03T00:00:00.000Z"))
    expect(task.timerLogs[0].endedAt).toBeNull()
    expect(task.createdAt).toEqual(new Date("2026-08-03T00:00:00.000Z"))
  })
})

describe("taskToCreatePayload", () => {
  it("タイトルのみの入力にデフォルト値を補完する", () => {
    const payload = taskToCreatePayload({ title: "新しいタスク" })

    expect(payload.title).toBe("新しいタスク")
    expect(payload.description).toBe("")
    expect(payload.status).toBe("todo")
    expect(payload.dueDate).toBeNull()
    expect(payload.completedAt).toBeNull()
    expect(payload.timerLogs).toEqual([])
    expect(payload.tags).toEqual([])
    expect(payload.subtasks).toEqual([])
    expect(payload.recurrence).toBeNull()
    expect(payload.createdAt).toBeInstanceOf(Timestamp)
    expect(payload.updatedAt).toBeInstanceOf(Timestamp)
  })

  it("指定した値を優先する", () => {
    const dueDate = new Date("2026-08-10T00:00:00.000Z")
    const payload = taskToCreatePayload({
      title: "資料作成",
      status: "in_progress",
      dueDate,
      priority: "medium",
      tags: ["tag-work"],
    })

    expect(payload.status).toBe("in_progress")
    expect((payload.dueDate as Timestamp).toDate()).toEqual(dueDate)
    expect(payload.priority).toBe("medium")
    expect(payload.tags).toEqual(["tag-work"])
  })
})

describe("taskToUpdatePayload", () => {
  it("渡したフィールドを変換し updatedAt を更新する", () => {
    const payload = taskToUpdatePayload({
      status: "done",
      completedAt: new Date("2026-08-03T09:00:00.000Z"),
    })

    expect(payload.status).toBe("done")
    expect((payload.completedAt as Timestamp).toDate()).toEqual(
      new Date("2026-08-03T09:00:00.000Z"),
    )
    expect(payload.updatedAt).toBeInstanceOf(Timestamp)
    expect(payload.id).toBeUndefined()
  })

  it("dueDateにnullを渡すとnullとして保存する", () => {
    const payload = taskToUpdatePayload({ dueDate: null })
    expect(payload.dueDate).toBeNull()
  })

  it("timerLogsを渡すとTimestampに変換する", () => {
    const startedAt = new Date("2026-08-03T09:00:00.000Z")
    const payload = taskToUpdatePayload({
      timerLogs: [{ startedAt, endedAt: null, durationMs: null }],
    })

    const timerLogs = payload.timerLogs as { startedAt: Timestamp; endedAt: Timestamp | null }[]
    expect(timerLogs[0].startedAt).toBeInstanceOf(Timestamp)
    expect(timerLogs[0].startedAt.toDate()).toEqual(startedAt)
    expect(timerLogs[0].endedAt).toBeNull()
  })
})

describe("taskToFirestore", () => {
  it("全フィールドを保存形式にし、読み戻すと元の Task に戻る", async () => {
    const { taskToFirestore } = await import("@/features/tasks/lib/taskConverter")
    const task = taskFromFirestore("task-1", {
      title: "資料作成",
      description: "メモ",
      status: "done",
      dueDate: Timestamp.fromDate(new Date("2026-09-06T00:00:00")),
      completedAt: Timestamp.fromDate(new Date("2026-09-06T10:00:00")),
      timerLogs: [
        {
          startedAt: Timestamp.fromDate(new Date("2026-09-06T09:00:00")),
          endedAt: Timestamp.fromDate(new Date("2026-09-06T09:30:00")),
          durationMs: 30 * 60_000,
        },
      ],
      priority: "low",
      tags: ["tag-life"],
      subtasks: [{ id: "s1", title: "a", done: false }],
      recurrence: { frequency: "weekly", daysOfWeek: null },
      createdAt: Timestamp.fromDate(new Date("2026-09-01T00:00:00")),
      updatedAt: Timestamp.fromDate(new Date("2026-09-06T10:00:00")),
    })

    const restored = taskFromFirestore("task-1", taskToFirestore(task))
    expect(restored).toEqual(task)
  })
})
