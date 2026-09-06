import dayjs, { type ManipulateType } from "dayjs"

import type { RecurrenceRule } from "@/types"

const UNIT_BY_FREQUENCY: Record<RecurrenceRule["frequency"], ManipulateType> = {
  daily: "day",
  weekly: "week",
  monthly: "month",
}

// 繰り返しタスクを完了したとき、次回分の期限を求める。
// 期限を過ぎてから完了した場合は「今日より後の直近の回」にする（時刻は元の期限に合わせる）。
export function nextOccurrenceDate(
  rule: RecurrenceRule,
  dueDate: Date | null,
  now: Date = new Date(),
): Date {
  const unit = UNIT_BY_FREQUENCY[rule.frequency]
  const today = dayjs(now).startOf("day")
  const base = dueDate ? dayjs(dueDate) : today

  let next = base.add(1, unit)
  if (!next.isAfter(today, "day")) {
    next = today.add(1, unit).hour(base.hour()).minute(base.minute())
  }
  return next.toDate()
}
