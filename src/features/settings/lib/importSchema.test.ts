import { describe, expect, it } from "vitest"

import { parseImportJson } from "@/features/settings/lib/importSchema"
import type { Report, Tag, Task } from "@/types"

const task: Task = {
  id: "task-1",
  title: "資料作成",
  description: "",
  status: "done",
  dueDate: new Date("2026-09-06T00:00:00"),
  completedAt: new Date("2026-09-06T10:00:00"),
  timerLogs: [
    {
      startedAt: new Date("2026-09-06T09:00:00"),
      endedAt: new Date("2026-09-06T09:42:15"),
      durationMs: 42 * 60_000 + 15_000,
    },
  ],
  priority: "high",
  tags: ["tag-work"],
  subtasks: [{ id: "sub-1", title: "下調べ", done: true }],
  recurrence: null,
  createdAt: new Date("2026-09-01T00:00:00"),
  updatedAt: new Date("2026-09-06T10:00:00"),
}

const report: Report = {
  id: "2026-09-06",
  date: new Date("2026-09-06T00:00:00"),
  status: "submitted",
  done: [
    {
      taskId: "task-1",
      title: "資料作成",
      completedAt: new Date("2026-09-06T10:00:00"),
      totalDurationMs: 42 * 60_000 + 15_000,
      included: true,
    },
  ],
  doneNote: "",
  tomorrow: "・次の資料",
  note: "順調",
  sections: [{ id: "sec-learn", label: "学んだこと", text: "学び" }],
  submittedAt: new Date("2026-09-06T21:00:00"),
  createdAt: new Date("2026-09-06T09:00:00"),
  updatedAt: new Date("2026-09-06T21:00:00"),
}

const tag: Tag = { id: "tag-work", name: "仕事", color: null }

describe("parseImportJson", () => {
  it("エクスポートしたJSONを読み戻すと日時が Date に復元される", () => {
    const text = JSON.stringify({ exportedAt: "2026-09-06T21:00:00.000Z", tasks: [task], reports: [report], tags: [tag] })
    const result = parseImportJson(text)

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.payload.tasks).toEqual([task])
    expect(result.payload.reports).toEqual([report])
    expect(result.payload.tags).toEqual([tag])
  })

  it("配列が無い項目は空として扱う", () => {
    const result = parseImportJson(JSON.stringify({ tags: [tag] }))
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.payload.tasks).toEqual([])
    expect(result.payload.reports).toEqual([])
  })

  it("JSONでなければエラーメッセージを返す", () => {
    const result = parseImportJson("{ not json")
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.message).toContain("JSON")
  })

  it("形式が違えば場所つきのエラーメッセージを返す", () => {
    const result = parseImportJson(JSON.stringify({ tasks: [{ ...task, status: "unknown" }] }))
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.message).toContain("tasks.0.status")
  })
})
