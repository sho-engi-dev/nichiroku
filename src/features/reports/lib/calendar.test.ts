import dayjs from "dayjs"
import { describe, expect, it } from "vitest"

import { buildMonthGrid } from "@/features/reports/lib/calendar"

// 2026年9月1日は火曜日
const september = dayjs("2026-09-01")

describe("buildMonthGrid", () => {
  it("月曜始まり: 1日が火曜なら先頭に空きが1つ", () => {
    const weeks = buildMonthGrid(september, "monday")
    expect(weeks[0][0]).toBeNull()
    expect(weeks[0][1]?.date()).toBe(1)
    expect(weeks.every((week) => week.length === 7)).toBe(true)
  })

  it("日曜始まり: 1日が火曜なら先頭に空きが2つ", () => {
    const weeks = buildMonthGrid(september, "sunday")
    expect(weeks[0][0]).toBeNull()
    expect(weeks[0][1]).toBeNull()
    expect(weeks[0][2]?.date()).toBe(1)
  })
})
