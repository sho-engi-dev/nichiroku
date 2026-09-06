import { describe, expect, it } from "vitest"

import { decideReminders, isInWindow, type ReminderContext, type TaskLite } from "./reminders"
import { DEFAULT_REMINDER_SETTINGS, EMPTY_REMINDER_STATE } from "./settings"
import dayjs from "dayjs"
import timezone from "dayjs/plugin/timezone"
import utc from "dayjs/plugin/utc"

dayjs.extend(utc)
dayjs.extend(timezone)

const TZ = "Asia/Tokyo"
// 2026-09-06 21:05 JST
const at = (time: string) => dayjs.tz(`2026-09-06 ${time}`, TZ).toDate()

function task(overrides: Partial<TaskLite> & Pick<TaskLite, "title">): TaskLite {
  return { status: "todo", dueDate: null, completedAt: null, recurrence: null, ...overrides }
}

function context(overrides: Partial<ReminderContext> = {}): ReminderContext {
  return {
    settings: { ...DEFAULT_REMINDER_SETTINGS, habitNudgeEnabled: true },
    state: EMPTY_REMINDER_STATE,
    now: at("21:05"),
    timeZone: TZ,
    reportSubmitted: false,
    tasks: [],
    appUrl: "https://example.test",
    ...overrides,
  }
}

describe("isInWindow", () => {
  it("設定時刻から15分未満なら true", () => {
    const base = dayjs.tz("2026-09-06 21:05", TZ)
    expect(isInWindow(base, "21:00")).toBe(true)
    expect(isInWindow(base, "21:05")).toBe(true)
    expect(isInWindow(base.add(10, "minute"), "21:00")).toBe(false)
    expect(isInWindow(base, "20:50")).toBe(false)
    expect(isInWindow(base, "bad")).toBe(false)
  })
})

describe("decideReminders: 日報リマインド", () => {
  it("未提出なら送り、送信済みの日付を記録する", () => {
    const tasks = [task({ title: "資料", status: "done", completedAt: at("10:00") })]
    const { messages, nextState } = decideReminders(context({ tasks }))
    expect(messages.map((m) => m.kind)).toEqual(["report"])
    expect(messages[0].subject).toContain("9月6日")
    expect(messages[0].text).toContain("1件")
    expect(messages[0].text).toContain("/reports/2026-09-06")
    expect(nextState.reportSentFor).toBe("2026-09-06")
  })

  it("提出済み・送信済み・時間外・無効のときは送らない", () => {
    expect(decideReminders(context({ reportSubmitted: true })).messages).toEqual([])
    expect(
      decideReminders(context({ state: { ...EMPTY_REMINDER_STATE, reportSentFor: "2026-09-06" } })).messages,
    ).toEqual([])
    expect(decideReminders(context({ now: at("20:30") })).messages).toEqual([])
    expect(
      decideReminders(
        context({ settings: { ...DEFAULT_REMINDER_SETTINGS, reportReminderEnabled: false } }),
      ).messages,
    ).toEqual([])
  })
})

describe("decideReminders: 期限リマインド", () => {
  it("翌日期限の未完了タスクがあれば一覧を送る", () => {
    const tasks = [
      task({ title: "明日の提出物", dueDate: dayjs.tz("2026-09-07 00:00", TZ).toDate() }),
      task({ title: "明後日", dueDate: dayjs.tz("2026-09-08 00:00", TZ).toDate() }),
      task({ title: "完了済み", status: "done", dueDate: dayjs.tz("2026-09-07 00:00", TZ).toDate() }),
    ]
    const { messages, nextState } = decideReminders(context({ now: at("18:02"), tasks }))
    expect(messages.map((m) => m.kind)).toEqual(["due"])
    expect(messages[0].text).toContain("・明日の提出物")
    expect(messages[0].text).not.toContain("明後日")
    expect(nextState.dueSentFor).toBe("2026-09-06")
  })

  it("該当タスクが無ければ送らないが、その日は判定済みにする", () => {
    const { messages, nextState } = decideReminders(context({ now: at("18:02") }))
    expect(messages).toEqual([])
    expect(nextState.dueSentFor).toBe("2026-09-06")
  })
})

describe("decideReminders: 習慣の声かけ", () => {
  const habitTasks = [
    task({ title: "英語", recurrence: "daily", status: "done", completedAt: dayjs.tz("2026-09-02 08:00", TZ).toDate() }),
    task({ title: "英語", recurrence: "daily", status: "todo" }),
    task({ title: "ストレッチ", recurrence: "daily", status: "done", completedAt: dayjs.tz("2026-09-05 08:00", TZ).toDate() }),
  ]

  it("朝9時に、3日以上途切れた習慣だけを送る", () => {
    const { messages, nextState } = decideReminders(context({ now: at("09:03"), tasks: habitTasks }))
    expect(messages.map((m) => m.kind)).toEqual(["habit"])
    expect(messages[0].text).toContain("英語（4日お休み）")
    expect(messages[0].text).not.toContain("ストレッチ")
    expect(nextState.habitNudgeSentFor).toEqual({ 英語: "2026-09-06" })
  })

  it("直近3日以内に送った習慣には再送しない", () => {
    const state = { ...EMPTY_REMINDER_STATE, habitNudgeSentFor: { 英語: "2026-09-05" } }
    expect(decideReminders(context({ now: at("09:03"), tasks: habitTasks, state })).messages).toEqual([])
  })

  it("一度も完了していない習慣は対象外", () => {
    const tasks = [task({ title: "新しい習慣", recurrence: "daily" })]
    expect(decideReminders(context({ now: at("09:03"), tasks })).messages).toEqual([])
  })
})
