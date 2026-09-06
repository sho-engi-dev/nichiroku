import { describe, expect, it } from "vitest"

import { parseQuickAdd } from "@/features/tasks/hooks/useQuickAddParser"

// 2026-09-06（日）
const now = new Date("2026-09-06T14:00:00")

describe("parseQuickAdd", () => {
  it("キーワードなしはタイトルだけ", () => {
    const result = parseQuickAdd("提案資料をつくる", now)
    expect(result).toEqual({
      title: "提案資料をつくる",
      dueDate: null,
      dueLabel: null,
      priority: null,
      tagNames: [],
    })
  })

  it("今日・明日・来週を期限にする", () => {
    expect(parseQuickAdd("今日 買い物", now).dueDate).toEqual(new Date("2026-09-06T00:00:00"))
    expect(parseQuickAdd("明日 買い物", now).dueDate).toEqual(new Date("2026-09-07T00:00:00"))
    expect(parseQuickAdd("来週 買い物", now).dueDate).toEqual(new Date("2026-09-13T00:00:00"))
    expect(parseQuickAdd("来週 買い物", now).title).toBe("買い物")
  })

  it("M/D は今年の日付、過ぎていれば来年", () => {
    expect(parseQuickAdd("9/20 提出", now).dueDate).toEqual(new Date("2026-09-20T00:00:00"))
    expect(parseQuickAdd("1/5 提出", now).dueDate).toEqual(new Date("2027-01-05T00:00:00"))
    expect(parseQuickAdd("13/40 提出", now).title).toBe("13/40 提出")
  })

  it("#タグ と !優先度 を取り出し、残りをタイトルにする", () => {
    const result = parseQuickAdd("明日 提案資料をつくる #仕事 #学習 !高", now)
    expect(result.title).toBe("提案資料をつくる")
    expect(result.tagNames).toEqual(["仕事", "学習"])
    expect(result.priority).toBe("high")
    expect(result.dueLabel).toBe("明日")
  })

  it("全角の記号・空白も扱う", () => {
    const result = parseQuickAdd("＃生活　掃除　！低", now)
    expect(result.title).toBe("掃除")
    expect(result.tagNames).toEqual(["生活"])
    expect(result.priority).toBe("low")
  })

  it("HH:mm で期限の時刻を指定できる（日付が無ければ今日）", () => {
    const withDate = parseQuickAdd("明日 18:00 定例会議", now)
    expect(withDate.dueDate).toEqual(new Date("2026-09-07T18:00:00"))
    expect(withDate.dueLabel).toBe("明日 18:00")
    expect(withDate.title).toBe("定例会議")

    const todayOnly = parseQuickAdd("9:30 朝会", now)
    expect(todayOnly.dueDate).toEqual(new Date("2026-09-06T09:30:00"))
    expect(todayOnly.dueLabel).toBe("今日 09:30")
    expect(parseQuickAdd("25:00 無効", now).title).toBe("25:00 無効")
  })

  it("複数の日付指定は最後が優先", () => {
    expect(parseQuickAdd("今日 明日 買い物", now).dueLabel).toBe("明日")
  })
})
