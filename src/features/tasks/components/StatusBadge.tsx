import { cn } from "@/lib/utils"
import type { TaskStatus } from "@/types"

const STATUS_META: Record<TaskStatus, { label: string; dotClassName: string; textClassName: string }> = {
  todo: {
    label: "未着手",
    dotClassName: "bg-muted-foreground-soft",
    textClassName: "text-muted-foreground-soft",
  },
  in_progress: {
    label: "進行中",
    dotClassName: "bg-primary",
    textClassName: "text-primary",
  },
  done: {
    label: "完了",
    dotClassName: "bg-done",
    textClassName: "text-done",
  },
}

export function StatusBadge({ status, className }: { status: TaskStatus; className?: string }) {
  const meta = STATUS_META[status]
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-[13px]", meta.textClassName, className)}>
      <span className={cn("size-[7px] shrink-0 rounded-full", meta.dotClassName)} />
      {meta.label}
    </span>
  )
}
