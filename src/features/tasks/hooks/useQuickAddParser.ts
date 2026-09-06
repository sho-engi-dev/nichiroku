import dayjs from "dayjs"
import { useMemo } from "react"

import type { Priority } from "@/types"

export type QuickAddParseResult = {
  title: string
  dueDate: Date | null
  dueLabel: string | null
  priority: Priority | null
  tagNames: string[]
}

const PRIORITY_BY_TOKEN: Record<string, Priority> = {
  高: "high",
  中: "medium",
  低: "low",
}

const DATE_KEYWORD_OFFSET_DAYS: Record<string, number> = {
  今日: 0,
  明日: 1,
  明後日: 2,
  来週: 7,
}

const MONTH_DAY_PATTERN = /^(\d{1,2})[/／](\d{1,2})$/
const TIME_PATTERN = /^(\d{1,2})[:：](\d{2})$/

function parseTime(token: string): { hour: number; minute: number } | null {
  const match = TIME_PATTERN.exec(token)
  if (!match) return null
  const hour = Number(match[1])
  const minute = Number(match[2])
  if (hour > 23 || minute > 59) return null
  return { hour, minute }
}

function parseMonthDay(token: string, today: dayjs.Dayjs): dayjs.Dayjs | null {
  const match = MONTH_DAY_PATTERN.exec(token)
  if (!match) return null
  const month = Number(match[1])
  const day = Number(match[2])
  if (month < 1 || month > 12 || day < 1 || day > 31) return null
  let date = today.month(month - 1).date(day)
  if (!date.isValid() || date.month() !== month - 1) return null
  // 過ぎた日付は来年の同日として扱う
  if (date.isBefore(today, "day")) date = date.add(1, "year")
  return date
}

// クイック追加の1行入力を解釈する。
// `今日/明日/来週/M/D` → 期限、`HH:mm` → 期限の時刻（日付が無ければ今日）、
// `#タグ名` → タグ、`!高/!中/!低` → 優先度、残りがタイトル。
export function parseQuickAdd(input: string, now: Date = new Date()): QuickAddParseResult {
  const today = dayjs(now).startOf("day")
  const titleParts: string[] = []
  let dueDate: dayjs.Dayjs | null = null
  let dueLabel: string | null = null
  let time: { hour: number; minute: number } | null = null
  let priority: Priority | null = null
  const tagNames: string[] = []

  for (const token of input.split(/[\s　]+/).filter(Boolean)) {
    const keywordOffset = DATE_KEYWORD_OFFSET_DAYS[token]
    if (keywordOffset !== undefined) {
      dueDate = today.add(keywordOffset, "day")
      dueLabel = token
      continue
    }
    const monthDay = parseMonthDay(token, today)
    if (monthDay) {
      dueDate = monthDay
      dueLabel = monthDay.format("M/D")
      continue
    }
    const parsedTime = parseTime(token)
    if (parsedTime) {
      time = parsedTime
      continue
    }
    if ((token.startsWith("#") || token.startsWith("＃")) && token.length > 1) {
      const name = token.slice(1)
      if (!tagNames.includes(name)) tagNames.push(name)
      continue
    }
    if ((token.startsWith("!") || token.startsWith("！")) && token.length === 2) {
      const parsed = PRIORITY_BY_TOKEN[token.slice(1)]
      if (parsed) {
        priority = parsed
        continue
      }
    }
    titleParts.push(token)
  }

  if (time) {
    const base = dueDate ?? today
    dueDate = base.hour(time.hour).minute(time.minute)
    dueLabel = `${dueLabel ?? "今日"} ${dueDate.format("HH:mm")}`
  }

  return {
    title: titleParts.join(" ").trim(),
    dueDate: dueDate ? dueDate.toDate() : null,
    dueLabel,
    priority,
    tagNames,
  }
}

export function useQuickAddParser(input: string): QuickAddParseResult {
  return useMemo(() => parseQuickAdd(input), [input])
}
