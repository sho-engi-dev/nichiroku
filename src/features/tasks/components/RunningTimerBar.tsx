import { Square } from "lucide-react"
import { Link } from "react-router-dom"

import { useElapsedTime } from "@/features/tasks/hooks/useElapsedTime"
import { formatDurationHMS } from "@/features/tasks/lib/formatters"

type RunningTimerBarProps = {
  taskId: string
  taskTitle: string
  startedAt: Date
  onStop: () => void
}

export function RunningTimerBar({ taskId, taskTitle, startedAt, onStop }: RunningTimerBarProps) {
  const elapsedMs = useElapsedTime(startedAt)

  return (
    <div className="flex w-full items-center gap-2.5 rounded-lg bg-accent-soft px-3.5 py-2.5">
      <span className="flex size-[26px] shrink-0 items-center justify-center rounded-full bg-primary">
        <Square className="size-2 text-card" fill="currentColor" strokeWidth={0} />
      </span>
      <span className="shrink-0 text-[11px] font-medium text-primary-deep">計測中</span>
      <Link
        to={`/tasks/${taskId}`}
        className="min-w-0 flex-1 truncate text-[11px] text-primary-deep hover:underline"
      >
        {taskTitle}
      </Link>
      <span className="shrink-0 font-mono text-sm font-medium text-primary-deep">
        {formatDurationHMS(elapsedMs)}
      </span>
      <button
        type="button"
        onClick={onStop}
        className="shrink-0 text-[11px] text-primary-deep underline underline-offset-2"
      >
        停止
      </button>
    </div>
  )
}
