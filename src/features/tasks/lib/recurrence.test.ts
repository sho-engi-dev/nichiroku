import { describe, expect, it } from "vitest"

import { nextOccurrenceDate } from "@/features/tasks/lib/recurrence"

const today = new Date("2026-09-06T00:00:00")

describe("nextOccurrenceDate", () => {
  it("daily: 期限の翌日", () => {
    const next = nextOccurrenceDate({ frequency: "daily", daysOfWeek: null }, today, today)
    expect(next).toEqual(new Date("2026-09-07T00:00:00"))
  })

  it("weekly: 7日後", () => {
    const next = nextOccurrenceDate({ frequency: "weekly", daysOfWeek: null }, today, today)
    expect(next).toEqual(new Date("2026-09-13T00:00:00"))
  })

  it("monthly: 翌月同日", () => {
    const next = nextOccurrenceDate({ frequency: "monthly", daysOfWeek: null }, today, today)
    expect(next).toEqual(new Date("2026-10-06T00:00:00"))
  })

  it("期限が過去のときは今日より後の直近の回にする", () => {
    const overdue = new Date("2026-09-01T00:00:00")
    const next = nextOccurrenceDate({ frequency: "daily", daysOfWeek: null }, overdue, today)
    expect(next).toEqual(new Date("2026-09-07T00:00:00"))
  })

  it("期限なし（null）のときは今日を基準にする", () => {
    const next = nextOccurrenceDate({ frequency: "weekly", daysOfWeek: null }, null, today)
    expect(next).toEqual(new Date("2026-09-13T00:00:00"))
  })
})
