import { useMemo } from "react"

import { Checkbox } from "@/components/ui/checkbox"
import { PlayButton } from "@/features/tasks/components/PlayButton"
import {
  buildTaskMetaSummary,
  formatDueDate,
  formatDuration,
  isTimerRunning,
  sumCompletedDurationMs,
} from "@/features/tasks/lib/formatters"
import { cn } from "@/lib/utils"
import type { Tag, Task } from "@/types"

type TaskCardProps = {
  task: Task
  tags: Tag[]
  onToggleDone: (id: string) => void
  onToggleTimer: (id: string) => void
  onOpen: (task: Task) => void
}

export function TaskCard({ task, tags, onToggleDone, onToggleTimer, onOpen }: TaskCardProps) {
  const tagNameById = useMemo(() => new Map(tags.map((tag) => [tag.id, tag.name])), [tags])
  const isDone = task.status === "done"
  const running = isTimerRunning(task.timerLogs)
  const dueInfo = formatDueDate(task.dueDate)
  // 毎日の習慣は日付が過ぎていても「今日」のものとして扱う
  const due =
    task.recurrence?.frequency === "daily" && dueInfo.isOverdue
      ? { ...dueInfo, label: "今日", isOverdue: false }
      : dueInfo
  const durationMs = sumCompletedDurationMs(task.timerLogs)
  const metaSummary = buildTaskMetaSummary(task, tagNameById)
  const dueClassName = isDone
    ? "text-muted-foreground"
    : due.isDueSoon
      ? "text-stamp"
      : "text-muted-foreground-soft"

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onOpen(task)}
      onKeyDown={(event) => {
        if (event.key === "Enter") onOpen(task)
      }}
      className="w-full cursor-pointer text-left"
    >
      {/* PC/タブレット：カード表示 */}
      <div className="hidden w-full flex-col gap-2 rounded-lg border border-border bg-card px-3.5 py-3 shadow-[0px_2px_6px_0px_rgba(61,74,92,0.08)] md:flex">
        <div className="flex w-full items-center gap-2.5">
          <PlayButton isRunning={running} onClick={() => onToggleTimer(task.id)} />
          <Checkbox
            checked={isDone}
            onClick={(event) => event.stopPropagation()}
            onCheckedChange={() => onToggleDone(task.id)}
          />
          <p
            className={cn(
              "min-w-0 flex-1 text-sm font-medium",
              isDone ? "text-muted-foreground-soft line-through" : "text-foreground",
            )}
          >
            {task.title}
          </p>
        </div>
        {metaSummary && <p className="w-full text-xs text-muted-foreground-soft">{metaSummary}</p>}
        <div className="flex w-full items-center justify-between gap-2">
          <span className={cn("shrink-0 text-xs", dueClassName)}>{due.label}</span>
          {durationMs > 0 && (
            <span className="shrink-0 font-mono text-xs text-muted-foreground-soft">
              {formatDuration(durationMs)}
            </span>
          )}
        </div>
      </div>

      {/* SP：リスト行表示 */}
      <div className="flex w-full items-center gap-2.5 border-b border-border px-0.5 py-[9px] md:hidden">
        <PlayButton isRunning={running} onClick={() => onToggleTimer(task.id)} />
        <Checkbox
          checked={isDone}
          className="size-4"
          onClick={(event) => event.stopPropagation()}
          onCheckedChange={() => onToggleDone(task.id)}
        />
        <div className="flex min-w-0 flex-1 flex-col gap-[3px]">
          <p
            className={cn(
              "truncate text-[13px]",
              isDone ? "text-muted-foreground-soft line-through" : "text-foreground",
            )}
          >
            {task.title}
          </p>
          {metaSummary && (
            <p className="truncate text-[10px] text-muted-foreground-soft">{metaSummary}</p>
          )}
        </div>
        <span className={cn("shrink-0 text-[10px]", dueClassName)}>{due.label}</span>
      </div>
    </div>
  )
}
