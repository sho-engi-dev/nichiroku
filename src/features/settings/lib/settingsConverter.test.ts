import { Timestamp } from "firebase/firestore"
import { describe, expect, it } from "vitest"

import {
  DEFAULT_SETTINGS,
  settingsFromFirestore,
  settingsToFirestore,
} from "@/features/settings/lib/settingsConverter"

describe("settingsFromFirestore", () => {
  it("ドキュメントが無ければ既定値", () => {
    expect(settingsFromFirestore(undefined)).toEqual(DEFAULT_SETTINGS)
  })

  it("保存されている値を既定値に上書きし、欠けている値は既定値のまま", () => {
    const settings = settingsFromFirestore({
      notifications: { reportReminderTime: "22:30", habitNudgeEnabled: true },
      display: { theme: "dark" },
      updatedAt: Timestamp.fromDate(new Date("2026-09-06T10:00:00")),
    })

    expect(settings.notifications.reportReminderTime).toBe("22:30")
    expect(settings.notifications.habitNudgeEnabled).toBe(true)
    expect(settings.notifications.dueReminderTime).toBe("18:00")
    expect(settings.display.theme).toBe("dark")
    expect(settings.display.weekStart).toBe("monday")
    expect(settings.template.doneLabel).toBe("やったこと")
    expect(settings.template.sections.map((s) => s.id)).toEqual(["tomorrow", "note"])
    expect(settings.updatedAt).toEqual(new Date("2026-09-06T10:00:00"))
  })

  it("旧形式のテンプレート（固定フィールド）は sections に移行して読む", () => {
    const settings = settingsFromFirestore({
      template: { tomorrowLabel: "あしたの予定", noteDefault: "■ うまくいったこと" },
    })
    expect(settings.template.sections).toEqual([
      { id: "tomorrow", kind: "tomorrow", label: "あしたの予定", defaultText: "" },
      { id: "note", kind: "note", label: "所感", defaultText: "■ うまくいったこと" },
    ])
  })

  it("sections 形式は不正な要素を除き、組み込みの重複は1つにする", () => {
    const settings = settingsFromFirestore({
      template: {
        sections: [
          { id: "note", kind: "note", label: "所感" },
          { id: "sec-1", kind: "custom", label: "学んだこと", defaultText: "・" },
          { id: "note2", kind: "note", label: "所感2" },
          { kind: "custom" },
        ],
      },
    })
    expect(settings.template.sections.map((s) => s.id)).toEqual(["note", "sec-1"])
  })

  it("型が違う値・不正な列挙値は既定値に戻す", () => {
    const settings = settingsFromFirestore({
      notifications: { reportReminderEnabled: "yes" },
      display: { theme: "sepia", weekStart: 3 },
    })

    expect(settings.notifications.reportReminderEnabled).toBe(true)
    expect(settings.display.theme).toBe("light")
    expect(settings.display.weekStart).toBe("monday")
  })
})

describe("settingsToFirestore", () => {
  it("部分更新をそのまま持ち、updatedAt を付ける", () => {
    const payload = settingsToFirestore({ display: { theme: "dark" } })
    expect(payload.display).toEqual({ theme: "dark" })
    expect(payload.notifications).toBeUndefined()
    expect(payload.updatedAt).toBeInstanceOf(Timestamp)
  })
})
