import { Timestamp } from "firebase/firestore"
import { describe, expect, it } from "vitest"

import {
  reportFromFirestore,
  reportToCreatePayload,
  reportToUpdatePayload,
} from "@/features/reports/lib/reportConverter"
import type { Report } from "@/types"

const completedAt = new Date("2026-09-06T09:00:00")

const report: Report = {
  id: "2026-09-06",
  date: new Date("2026-09-06T00:00:00"),
  status: "draft",
  done: [{ taskId: "t1", title: "資料作成", completedAt, totalDurationMs: 60_000, included: true }],
  doneNote: "問い合わせ対応",
  tomorrow: "明日の予定",
  note: "所感",
  sections: [{ id: "sec-learn", label: "学んだこと", text: "学び" }],
  submittedAt: null,
  createdAt: new Date("2026-09-06T08:00:00"),
  updatedAt: new Date("2026-09-06T08:30:00"),
}

describe("reportToCreatePayload / reportFromFirestore", () => {
  it("Date を Timestamp に変換して保存し、読み戻すと元の Report に戻る", () => {
    const payload = reportToCreatePayload(report)

    expect(payload.id).toBeUndefined()
    expect(payload.date).toBeInstanceOf(Timestamp)
    expect(payload.submittedAt).toBeNull()
    expect(payload.done[0].completedAt).toBeInstanceOf(Timestamp)

    const restored = reportFromFirestore("2026-09-06", payload)
    expect(restored).toEqual(report)
  })

  it("欠けているフィールドは既定値で補う", () => {
    const now = Timestamp.fromDate(new Date("2026-09-06T00:00:00"))
    const restored = reportFromFirestore("2026-09-06", { date: now, createdAt: now, updatedAt: now })

    expect(restored.status).toBe("draft")
    expect(restored.done).toEqual([])
    expect(restored.doneNote).toBe("")
    expect(restored.tomorrow).toBe("")
    expect(restored.note).toBe("")
    expect(restored.sections).toEqual([])
    expect(restored.submittedAt).toBeNull()
  })
})

describe("reportToUpdatePayload", () => {
  it("渡したフィールドだけを変換し updatedAt を更新する", () => {
    const submittedAt = new Date("2026-09-06T21:00:00")
    const payload = reportToUpdatePayload({ status: "submitted", submittedAt })

    expect(payload.status).toBe("submitted")
    expect((payload.submittedAt as Timestamp).toDate()).toEqual(submittedAt)
    expect(payload.updatedAt).toBeInstanceOf(Timestamp)
    expect(payload.done).toBeUndefined()
    expect(payload.id).toBeUndefined()
  })

  it("done を渡すと completedAt を Timestamp に変換する", () => {
    const payload = reportToUpdatePayload({ done: report.done })
    expect(payload.done[0].completedAt).toBeInstanceOf(Timestamp)
    expect(payload.done[0].included).toBe(true)
  })
})
