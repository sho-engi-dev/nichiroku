import dayjs from "dayjs"
import { describe, expect, it } from "vitest"

import { startOfWeek, weekdayLabels } from "@/lib/date"

// 2026-09-06 は日曜日
const sunday = dayjs("2026-09-06T15:00:00")

describe("startOfWeek", () => {
  it("月曜始まり: 日曜日は前の月曜が週の初日", () => {
    expect(startOfWeek(sunday, "monday").format("YYYY-MM-DD")).toBe("2026-08-31")
  })

  it("日曜始まり: 日曜日はその日が週の初日", () => {
    expect(startOfWeek(sunday, "sunday").format("YYYY-MM-DD")).toBe("2026-09-06")
  })

  it("水曜日から見た週の初日", () => {
    const wednesday = dayjs("2026-09-09T09:00:00")
    expect(startOfWeek(wednesday, "monday").format("YYYY-MM-DD")).toBe("2026-09-07")
    expect(startOfWeek(wednesday, "sunday").format("YYYY-MM-DD")).toBe("2026-09-06")
  })
})

describe("weekdayLabels", () => {
  it("開始曜日に合わせて並ぶ", () => {
    expect(weekdayLabels("monday")).toEqual(["月", "火", "水", "木", "金", "土", "日"])
    expect(weekdayLabels("sunday")).toEqual(["日", "月", "火", "水", "木", "金", "土"])
  })
})
