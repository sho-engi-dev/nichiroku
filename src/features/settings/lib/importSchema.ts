import { z } from "zod"

import type { Report, Tag, Task } from "@/types"

// エクスポート（JSON.stringify）で ISO 文字列になった日時を Date に戻す
const dateField = z.coerce.date()
const nullableDateField = z.union([z.null(), dateField])

const timerLogSchema = z.object({
  startedAt: dateField,
  endedAt: nullableDateField,
  durationMs: z.number().nullable(),
})

const subtaskSchema = z.object({
  id: z.string(),
  title: z.string(),
  done: z.boolean(),
})

const recurrenceSchema = z.object({
  frequency: z.enum(["daily", "weekly", "monthly"]),
  daysOfWeek: z.array(z.number()).nullable(),
})

const taskSchema = z.object({
  id: z.string().min(1),
  title: z.string(),
  description: z.string().default(""),
  status: z.enum(["todo", "in_progress", "done"]),
  dueDate: nullableDateField,
  completedAt: nullableDateField,
  timerLogs: z.array(timerLogSchema).default([]),
  priority: z.enum(["high", "medium", "low"]).nullable(),
  tags: z.array(z.string()).default([]),
  subtasks: z.array(subtaskSchema).default([]),
  recurrence: recurrenceSchema.nullable(),
  createdAt: dateField,
  updatedAt: dateField,
})

const doneSnapshotSchema = z.object({
  taskId: z.string(),
  title: z.string(),
  completedAt: dateField,
  totalDurationMs: z.number().nullable(),
  included: z.boolean(),
})

const reportSectionSchema = z.object({
  id: z.string().min(1),
  label: z.string().default(""),
  text: z.string().default(""),
})

const reportSchema = z.object({
  id: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "日報IDは YYYY-MM-DD 形式です"),
  date: dateField,
  status: z.enum(["draft", "submitted"]),
  done: z.array(doneSnapshotSchema).default([]),
  doneNote: z.string().default(""),
  tomorrow: z.string().default(""),
  note: z.string().default(""),
  sections: z.array(reportSectionSchema).default([]),
  submittedAt: nullableDateField,
  createdAt: dateField,
  updatedAt: dateField,
})

const tagSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  color: z.string().nullable(),
})

export const importPayloadSchema = z.object({
  tasks: z.array(taskSchema).default([]),
  reports: z.array(reportSchema).default([]),
  tags: z.array(tagSchema).default([]),
})

export type ImportPayload = { tasks: Task[]; reports: Report[]; tags: Tag[] }

export type ImportParseResult =
  | { ok: true; payload: ImportPayload }
  | { ok: false; message: string }

export function parseImportJson(text: string): ImportParseResult {
  let json: unknown
  try {
    json = JSON.parse(text)
  } catch {
    return { ok: false, message: "JSONとして読み込めませんでした。" }
  }

  const result = importPayloadSchema.safeParse(json)
  if (!result.success) {
    const issue = result.error.issues[0]
    const path = issue.path.map(String).join(".")
    return { ok: false, message: `形式が正しくありません（${path || "root"}: ${issue.message}）` }
  }

  const payload: ImportPayload = result.data
  return { ok: true, payload }
}
