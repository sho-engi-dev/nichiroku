import { describe, expect, it } from "vitest"

import {
  BUILT_IN_SECTIONS,
  addSection,
  initialReportTexts,
  moveSection,
  removeSection,
  reportPatchFromTexts,
  sectionsForDisplay,
  textsFromReport,
} from "@/features/reports/lib/templateSections"
import type { Report, ReportTemplate } from "@/types"

const template: ReportTemplate = {
  doneLabel: "やったこと",
  sections: [
    BUILT_IN_SECTIONS.tomorrow,
    { id: "sec-learn", kind: "custom", label: "学んだこと", defaultText: "・" },
    { ...BUILT_IN_SECTIONS.note, defaultText: "■ うまくいったこと" },
  ],
}

const report: Report = {
  id: "2026-09-06",
  date: new Date("2026-09-06T00:00:00"),
  status: "draft",
  done: [],
  doneNote: "問い合わせ対応",
  tomorrow: "明日の予定",
  note: "所感の本文",
  sections: [
    { id: "sec-learn", label: "学んだこと", text: "学び" },
    { id: "sec-old", label: "昔のセクション", text: "残っている本文" },
  ],
  submittedAt: null,
  createdAt: new Date("2026-09-06T09:00:00"),
  updatedAt: new Date("2026-09-06T09:00:00"),
}

describe("テンプレートの編集", () => {
  it("組み込みセクションは同じ種類を2つ追加できない", () => {
    expect(addSection(template, BUILT_IN_SECTIONS.note).sections).toHaveLength(3)
    const without = removeSection(template, "note")
    expect(without.sections.map((s) => s.id)).toEqual(["tomorrow", "sec-learn"])
    expect(addSection(without, BUILT_IN_SECTIONS.note).sections).toHaveLength(3)
  })

  it("並べ替えは端で止まる", () => {
    expect(moveSection(template, "tomorrow", -1)).toBe(template)
    expect(moveSection(template, "sec-learn", -1).sections.map((s) => s.id)).toEqual([
      "sec-learn",
      "tomorrow",
      "note",
    ])
  })
})

describe("日報との対応づけ", () => {
  it("新しい下書きには初期テキストが入る", () => {
    expect(initialReportTexts(template)).toEqual({
      tomorrow: "",
      note: "■ うまくいったこと",
      sections: [{ id: "sec-learn", label: "学んだこと", text: "・" }],
    })
  })

  it("本文を id ごとに取り出し、保存時には消えたセクションの本文も残す", () => {
    const texts = textsFromReport(report, template)
    expect(texts).toEqual({
      done: "問い合わせ対応",
      tomorrow: "明日の予定",
      "sec-learn": "学び",
      note: "所感の本文",
    })

    const patch = reportPatchFromTexts({ ...texts, "sec-learn": "学び2", note: "更新" }, report, template)
    expect(patch.doneNote).toBe("問い合わせ対応")
    expect(patch.tomorrow).toBe("明日の予定")
    expect(patch.note).toBe("更新")
    expect(patch.sections).toEqual([
      { id: "sec-learn", label: "学んだこと", text: "学び2" },
      { id: "sec-old", label: "昔のセクション", text: "残っている本文" },
    ])
  })

  it("表示用にはテンプレートから消えたセクションも本文があれば並ぶ", () => {
    const shown = sectionsForDisplay(report, removeSection(template, "note"))
    expect(shown.map((s) => s.label)).toEqual(["明日やること", "学んだこと", "所感", "昔のセクション"])
  })
})
