import { describe, expect, it } from "vitest"

import { searchAll } from "@/features/search/lib/search"
import type { Report, Task } from "@/types"

function task(id: string, title: string, description = ""): Task {
  return {
    id,
    title,
    description,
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
  }
}

function report(
  id: string,
  note: string,
  tomorrow = "",
  doneTitles: string[] = [],
  sections: Report["sections"] = [],
): Report {
  return {
    id,
    date: new Date(`${id}T00:00:00`),
    status: "submitted",
    doneNote: "",
    sections,
    done: doneTitles.map((title) => ({
      taskId: title,
      title,
      completedAt: new Date(`${id}T10:00:00`),
      totalDurationMs: null,
      included: true,
    })),
    tomorrow,
    note,
    submittedAt: new Date(`${id}T21:00:00`),
    createdAt: new Date(`${id}T09:00:00`),
    updatedAt: new Date(`${id}T21:00:00`),
  }
}

const tasks = [
  task("t1", "クライアント提案資料の作成"),
  task("t2", "英語の勉強", "TOEIC の単語帳を進める"),
  task("t3", "掃除"),
]
const reports = [
  report("2026-09-05", "提案がうまくいった", "・資料の修正"),
  report("2026-09-04", "順調", "", ["週次ミーティングの準備"]),
  report("2026-09-03", "", "", [], [{ id: "sec-learn", label: "学んだこと", text: "Firestoreのトランザクション" }]),
]

describe("searchAll", () => {
  it("2文字未満は検索しない", () => {
    expect(searchAll("提", tasks, reports)).toEqual({ tasks: [], reports: [] })
  })

  it("タスクはタイトルとメモ、日報は所感・明日・完了タスク名で部分一致する", () => {
    const result = searchAll("提案", tasks, reports)
    expect(result.tasks.map((h) => h.id)).toEqual(["t1"])
    expect(result.reports.map((h) => h.id)).toEqual(["2026-09-05"])

    expect(searchAll("toeic", tasks, reports).tasks[0].snippet).toContain("TOEIC")
    expect(searchAll("ミーティング", tasks, reports).reports.map((h) => h.id)).toEqual(["2026-09-04"])
  })

  it("追加したセクションの本文でも日報を引ける", () => {
    expect(searchAll("トランザクション", tasks, reports).reports.map((h) => h.id)).toEqual(["2026-09-03"])
  })

  it("全角英数でも一致し、日付でも日報を引ける", () => {
    expect(searchAll("ＴＯＥＩＣ", tasks, reports).tasks.map((h) => h.id)).toEqual(["t2"])
    expect(searchAll("9月4日", tasks, reports).reports.map((h) => h.id)).toEqual(["2026-09-04"])
  })

  it("遷移先のパスを持つ", () => {
    const result = searchAll("提案", tasks, reports)
    expect(result.tasks[0].to).toBe("/tasks/t1")
    expect(result.reports[0].to).toBe("/reports/2026-09-05")
  })
})
