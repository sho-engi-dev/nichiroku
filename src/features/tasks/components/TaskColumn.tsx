import { useDroppable } from "@dnd-kit/core"
import { Plus } from "lucide-react"

import { DraggableTaskCard } from "@/features/tasks/components/DraggableTaskCard"
import { TaskCard } from "@/features/tasks/components/TaskCard"
import type { BoardColumnKey } from "@/features/tasks/lib/board"
import { cn } from "@/lib/utils"
import type { Tag, Task } from "@/types"

type TaskColumnProps = {
  columnKey: BoardColumnKey
  title: string
  count: number
  tasks: Task[]
  /** 期限を過ぎた未完了（今日列の先頭に出す） */
  overdueTasks?: Task[]
  doneTasks?: Task[]
  tags: Tag[]
  showTodayDot?: boolean
  addLabel: string
  onAddClick: () => void
  onToggleDone: (id: string) => void
  onToggleTimer: (id: string) => void
  onOpenTask: (task: Task) => void
}

export function TaskColumn({
  columnKey,
  title,
  count,
  tasks,
  overdueTasks = [],
  doneTasks = [],
  tags,
  showTodayDot = false,
  addLabel,
  onAddClick,
  onToggleDone,
  onToggleTimer,
  onOpenTask,
}: TaskColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id: columnKey })

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "flex w-full flex-col gap-2.5 rounded-[10px] bg-surface-muted p-3.5 transition-shadow",
        isOver && "ring-2 ring-primary/50",
      )}
    >
      <div className="flex items-end justify-between gap-2 px-0.5 pb-1">
        <div className="flex items-end gap-2">
          <p className="font-serif text-[15px] text-heading">{title}</p>
          <p className="text-xs text-muted-foreground-soft">{count}件</p>
        </div>
        {showTodayDot && <span className="size-2 shrink-0 rounded-full bg-primary" />}
      </div>

      {overdueTasks.length > 0 && (
        <div className="flex flex-col gap-2.5">
          <p className="px-0.5 text-xs font-medium text-stamp">期限切れ {overdueTasks.length}件</p>
          {overdueTasks.map((task) => (
            <DraggableTaskCard
              key={task.id}
              task={task}
              tags={tags}
              column={columnKey}
              onToggleDone={onToggleDone}
              onToggleTimer={onToggleTimer}
              onOpen={onOpenTask}
            />
          ))}
          {tasks.length > 0 && <span className="h-px w-full bg-border" />}
        </div>
      )}

      {tasks.map((task) => (
        <DraggableTaskCard
          key={task.id}
          task={task}
          tags={tags}
          column={columnKey}
          onToggleDone={onToggleDone}
          onToggleTimer={onToggleTimer}
          onOpen={onOpenTask}
        />
      ))}

      {tasks.length === 0 && overdueTasks.length === 0 && (
        <p className="px-0.5 py-3 text-center text-xs text-muted-foreground-soft">
          ここにカードをドロップできます
        </p>
      )}

      {doneTasks.length > 0 && (
        <div className="flex flex-col gap-1.5 px-0.5 pt-2">
          <p className="text-xs text-muted-foreground-soft">
            完了 {doneTasks.length}件 → 日報の下書きへ
          </p>
          {doneTasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              tags={tags}
              onToggleDone={onToggleDone}
              onToggleTimer={onToggleTimer}
              onOpen={onOpenTask}
            />
          ))}
        </div>
      )}

      <button
        type="button"
        onClick={onAddClick}
        className="flex items-center gap-1 px-1 pt-2 pb-0.5 text-[13px] text-muted-foreground hover:text-foreground"
      >
        <Plus className="size-3.5" />
        {addLabel}
      </button>
    </div>
  )
}
