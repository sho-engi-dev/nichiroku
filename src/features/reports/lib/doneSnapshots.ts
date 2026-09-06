import dayjs from "dayjs"

import { sumCompletedDurationMs } from "@/features/tasks/lib/formatters"
import type { DoneTaskSnapshot, Task } from "@/types"

type CompletedTask = Task & { completedAt: Date }

function isCompletedOn(task: Task, dateStr: string): task is CompletedTask {
  return (
    task.status === "done" &&
    task.completedAt !== null &&
    dayjs(task.completedAt).format("YYYY-MM-DD") === dateStr
  )
}

// その日に完了したタスクを、日報に載せるスナップショット（コピー）へ変換する
export function buildDoneSnapshots(tasks: Task[], dateStr: string): DoneTaskSnapshot[] {
  return tasks
    .filter((task): task is CompletedTask => isCompletedOn(task, dateStr))
    .sort((a, b) => a.completedAt.getTime() - b.completedAt.getTime())
    .map((task) => {
      const totalMs = sumCompletedDurationMs(task.timerLogs)
      return {
        taskId: task.id,
        title: task.title,
        completedAt: task.completedAt,
        totalDurationMs: totalMs > 0 ? totalMs : null,
        included: true,
      }
    })
}

// 最新の完了タスクに合わせつつ、ユーザーが外したチェック（included）は維持する
export function mergeDoneSnapshots(
  existing: DoneTaskSnapshot[],
  fresh: DoneTaskSnapshot[],
): DoneTaskSnapshot[] {
  return fresh.map((snap) => {
    const prev = existing.find((e) => e.taskId === snap.taskId)
    return prev ? { ...snap, included: prev.included } : snap
  })
}

export function areDoneSnapshotsEqual(a: DoneTaskSnapshot[], b: DoneTaskSnapshot[]): boolean {
  if (a.length !== b.length) return false
  return a.every((snap, i) => {
    const other = b[i]
    return (
      snap.taskId === other.taskId &&
      snap.title === other.title &&
      snap.completedAt.getTime() === other.completedAt.getTime() &&
      snap.totalDurationMs === other.totalDurationMs &&
      snap.included === other.included
    )
  })
}
