import type { DocumentData } from "firebase/firestore"

import { toDate, toDateOrNull, toTimestamp, toTimestampOrNull } from "@/lib/timestamp"
import type { DoneTaskSnapshot, Report, ReportSection, ReportStatus } from "@/types"

function snapshotFromFirestore(raw: DocumentData): DoneTaskSnapshot {
  return {
    taskId: raw.taskId,
    title: raw.title,
    completedAt: toDate(raw.completedAt),
    totalDurationMs: raw.totalDurationMs ?? null,
    included: raw.included ?? true,
  }
}

function snapshotToFirestore(snap: DoneTaskSnapshot): DocumentData {
  return {
    taskId: snap.taskId,
    title: snap.title,
    completedAt: toTimestamp(snap.completedAt),
    totalDurationMs: snap.totalDurationMs,
    included: snap.included,
  }
}

function sectionFromFirestore(raw: unknown): ReportSection | null {
  if (typeof raw !== "object" || raw === null) return null
  const source = raw as Record<string, unknown>
  if (typeof source.id !== "string" || !source.id) return null
  return {
    id: source.id,
    label: typeof source.label === "string" ? source.label : "",
    text: typeof source.text === "string" ? source.text : "",
  }
}

export function reportFromFirestore(id: string, raw: DocumentData): Report {
  return {
    id,
    date: toDate(raw.date),
    status: (raw.status as ReportStatus | undefined) ?? "draft",
    done: ((raw.done as DocumentData[] | undefined) ?? []).map(snapshotFromFirestore),
    doneNote: typeof raw.doneNote === "string" ? raw.doneNote : "",
    tomorrow: raw.tomorrow ?? "",
    note: raw.note ?? "",
    sections: Array.isArray(raw.sections)
      ? raw.sections.map(sectionFromFirestore).filter((s): s is ReportSection => s !== null)
      : [],
    submittedAt: toDateOrNull(raw.submittedAt),
    createdAt: toDate(raw.createdAt),
    updatedAt: toDate(raw.updatedAt),
  }
}

export function reportToCreatePayload(report: Report): DocumentData {
  return {
    date: toTimestamp(report.date),
    status: report.status,
    done: report.done.map(snapshotToFirestore),
    doneNote: report.doneNote,
    tomorrow: report.tomorrow,
    note: report.note,
    sections: report.sections.map((section) => ({ ...section })),
    submittedAt: toTimestampOrNull(report.submittedAt),
    createdAt: toTimestamp(report.createdAt),
    updatedAt: toTimestamp(report.updatedAt),
  }
}

export function reportToUpdatePayload(patch: Partial<Report>): DocumentData {
  const payload: DocumentData = { ...patch, updatedAt: toTimestamp(new Date()) }

  if (patch.date) payload.date = toTimestamp(patch.date)
  if (patch.createdAt) payload.createdAt = toTimestamp(patch.createdAt)
  if ("submittedAt" in patch) payload.submittedAt = toTimestampOrNull(patch.submittedAt ?? null)
  if (patch.done) payload.done = patch.done.map(snapshotToFirestore)

  delete payload.id
  return payload
}
