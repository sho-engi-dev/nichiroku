import { Timestamp } from "firebase/firestore"
import { describe, expect, it } from "vitest"

import { toDate, toDateOrNull, toTimestamp, toTimestampOrNull } from "@/lib/timestamp"

describe("toDateOrNull", () => {
  it("Timestampを渡すとDateに変換する", () => {
    const timestamp = Timestamp.fromDate(new Date("2026-08-03T10:00:00.000Z"))
    const result = toDateOrNull(timestamp)
    expect(result).toBeInstanceOf(Date)
    expect(result?.toISOString()).toBe("2026-08-03T10:00:00.000Z")
  })

  it("nullを渡すとnullを返す", () => {
    expect(toDateOrNull(null)).toBeNull()
  })

  it("undefinedを渡すとnullを返す", () => {
    expect(toDateOrNull(undefined)).toBeNull()
  })
})

describe("toTimestampOrNull", () => {
  it("Dateを渡すとTimestampに変換する", () => {
    const date = new Date("2026-08-03T10:00:00.000Z")
    const result = toTimestampOrNull(date)
    expect(result).toBeInstanceOf(Timestamp)
    expect(result?.toDate().toISOString()).toBe("2026-08-03T10:00:00.000Z")
  })

  it("nullを渡すとnullを返す", () => {
    expect(toTimestampOrNull(null)).toBeNull()
  })
})

describe("toDate / toTimestamp", () => {
  it("往復変換しても値が保持される", () => {
    const date = new Date("2026-01-01T00:00:00.000Z")
    expect(toDate(toTimestamp(date)).toISOString()).toBe(date.toISOString())
  })
})
