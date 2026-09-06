import { describe, expect, it } from "vitest"

import { buildReportText } from "@/features/reports/lib/reportText"
import { BUILT_IN_SECTIONS } from "@/features/reports/lib/templateSections"
import type { Report, ReportTemplate } from "@/types"

const template: ReportTemplate = {
  doneLabel: "やったこと",
  sections: [BUILT_IN_SECTIONS.tomorrow, BUILT_IN_SECTIONS.note],
}

const report: Report = {
  id: "2026-09-06",
  date: new Date("2026-09-06T00:00:00"),
  status: "submitted",
  done: [
    { taskId: "a", title: "提案資料の作成", completedAt: new Date("2026-09-06T10:00:00"), totalDurationMs: 80 * 60_000, included: true },
    { taskId: "b", title: "除外したタスク", completedAt: new Date("2026-09-06T11:00:00"), totalDurationMs: null, included: false },
  ],
  doneNote: "電話対応 2件",
  tomorrow: "・資料の仕上げ",
  note: "",
  sections: [{ id: "sec-old", label: "学んだこと", text: "トランザクション" }],
  submittedAt: new Date("2026-09-06T21:00:00"),
  createdAt: new Date("2026-09-06T09:00:00"),
  updatedAt: new Date("2026-09-06T21:00:00"),
}

describe("buildReportText", () => {
  it("見出し付きのプレーンテキストにし、空のセクションと除外タスクは含めない", () => {
    expect(buildReportText(report, template)).toBe(
      [
        "2026/9/6（日）の日報",
        "",
        "■ やったこと",
        "・提案資料の作成（1時間20分）",
        "電話対応 2件",
        "",
        "■ 明日やること",
        "・資料の仕上げ",
        "",
        "■ 学んだこと",
        "トランザクション",
      ].join("\n"),
    )
  })
})
