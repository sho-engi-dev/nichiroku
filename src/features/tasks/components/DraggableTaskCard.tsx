import { useDraggable } from "@dnd-kit/core"

import { TaskCard } from "@/features/tasks/components/TaskCard"
import type { BoardColumnKey } from "@/features/tasks/lib/board"
import { cn } from "@/lib/utils"
import type { Tag, Task } from "@/types"

type DraggableTaskCardProps = {
  task: Task
  tags: Tag[]
  column: BoardColumnKey
  onToggleDone: (id: string) => void
  onToggleTimer: (id: string) => void
  onOpen: (task: Task) => void
}

// カンバン内でドラッグできるカード。ドラッグ中は元の位置を薄く表示し、実体は DragOverlay に描く
export function DraggableTaskCard({ task, tags, column, ...handlers }: DraggableTaskCardProps) {
  const { setNodeRef, listeners, isDragging } = useDraggable({
    id: task.id,
    data: { column },
  })

  return (
    <div ref={setNodeRef} {...listeners} className={cn(isDragging && "opacity-40")}>
      <TaskCard task={task} tags={tags} {...handlers} />
    </div>
  )
}
