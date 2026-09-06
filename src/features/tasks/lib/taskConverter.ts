import type { DocumentData } from "firebase/firestore"

import { toDate, toDateOrNull, toTimestamp, toTimestampOrNull } from "@/lib/timestamp"
import type { Task, TimerLog } from "@/types"

export type NewTaskInput = Partial<Task> & Pick<Task, "title">

function timerLogFromFirestore(raw: DocumentData): TimerLog {
  return {
    startedAt: toDate(raw.startedAt),
    endedAt: toDateOrNull(raw.endedAt),
    durationMs: raw.durationMs ?? null,
  }
}

function timerLogToFirestore(log: TimerLog): DocumentData {
  return {
    startedAt: toTimestamp(log.startedAt),
    endedAt: toTimestampOrNull(log.endedAt),
    durationMs: log.durationMs,
  }
}

export function taskFromFirestore(id: string, raw: DocumentData): Task {
  return {
    id,
    title: raw.title,
    description: raw.description,
    status: raw.status,
    dueDate: toDateOrNull(raw.dueDate),
    completedAt: toDateOrNull(raw.completedAt),
    timerLogs: (raw.timerLogs as DocumentData[]).map(timerLogFromFirestore),
    priority: raw.priority,
    tags: raw.tags,
    subtasks: raw.subtasks,
    recurrence: raw.recurrence,
    createdAt: toDate(raw.createdAt),
    updatedAt: toDate(raw.updatedAt),
  }
}

export function taskToCreatePayload(input: NewTaskInput): DocumentData {
  const now = new Date()
  return {
    title: input.title,
    description: input.description ?? "",
    status: input.status ?? "todo",
    dueDate: toTimestampOrNull(input.dueDate ?? null),
    completedAt: null,
    timerLogs: [],
    priority: input.priority ?? null,
    tags: input.tags ?? [],
    subtasks: input.subtasks ?? [],
    recurrence: input.recurrence ?? null,
    createdAt: toTimestamp(now),
    updatedAt: toTimestamp(now),
  }
}

// インポート（バックアップからの復元）用に、Task の全フィールドをそのまま保存形式にする
export function taskToFirestore(task: Task): DocumentData {
  return {
    title: task.title,
    description: task.description,
    status: task.status,
    dueDate: toTimestampOrNull(task.dueDate),
    completedAt: toTimestampOrNull(task.completedAt),
    timerLogs: task.timerLogs.map(timerLogToFirestore),
    priority: task.priority,
    tags: task.tags,
    subtasks: task.subtasks,
    recurrence: task.recurrence,
    createdAt: toTimestamp(task.createdAt),
    updatedAt: toTimestamp(task.updatedAt),
  }
}

export function taskToUpdatePayload(patch: Partial<Task>): DocumentData {
  const payload: DocumentData = { ...patch, updatedAt: toTimestamp(new Date()) }

  if ("dueDate" in patch) payload.dueDate = toTimestampOrNull(patch.dueDate ?? null)
  if ("completedAt" in patch) payload.completedAt = toTimestampOrNull(patch.completedAt ?? null)
  if (patch.timerLogs) payload.timerLogs = patch.timerLogs.map(timerLogToFirestore)

  delete payload.id
  return payload
}
