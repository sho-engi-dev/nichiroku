import {
  DndContext,
  DragOverlay,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core"
import { useState } from "react"

import { TaskCard } from "@/features/tasks/components/TaskCard"
import { TaskColumn } from "@/features/tasks/components/TaskColumn"
import { groupTasksForBoard, isBoardColumnKey, type BoardColumnKey } from "@/features/tasks/lib/board"
import type { Tag, Task } from "@/types"

type KanbanBoardProps = {
  tasks: Task[]
  tags: Tag[]
  onToggleDone: (id: string) => void
  onToggleTimer: (id: string) => void
  onOpenTask: (task: Task) => void
  onAddToColumn: (column: BoardColumnKey) => void
  /** 列間ドラッグ＝期限変更。移動先の列を通知する */
  onMoveTask: (taskId: string, column: BoardColumnKey) => void
}

const noop = () => undefined

export function KanbanBoard({
  tasks,
  tags,
  onToggleDone,
  onToggleTimer,
  onOpenTask,
  onAddToColumn,
  onMoveTask,
}: KanbanBoardProps) {
  const { overdue, todayActive, doneToday, upcoming, someday } = groupTasksForBoard(tasks)
  const [activeTask, setActiveTask] = useState<Task | null>(null)

  // クリック（カードを開く）とドラッグを区別するため、少し動かしてから／長押ししてからドラッグ開始
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
  )

  const handleDragStart = (event: DragStartEvent) => {
    setActiveTask(tasks.find((task) => task.id === event.active.id) ?? null)
  }

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveTask(null)
    const from: unknown = event.active.data.current?.column
    const to: unknown = event.over?.id
    if (!isBoardColumnKey(to) || (isBoardColumnKey(from) && from === to)) return
    onMoveTask(String(event.active.id), to)
  }

  return (
    <DndContext
      sensors={sensors}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={() => setActiveTask(null)}
    >
      <div className="hidden w-full grid-cols-1 items-start gap-4 md:grid md:grid-cols-2 lg:grid-cols-3">
        <TaskColumn
          columnKey="today"
          title="今日"
          count={todayActive.length + overdue.length}
          tasks={todayActive}
          overdueTasks={overdue}
          doneTasks={doneToday}
          tags={tags}
          showTodayDot
          addLabel="今日のタスクを追加"
          onAddClick={() => onAddToColumn("today")}
          onToggleDone={onToggleDone}
          onToggleTimer={onToggleTimer}
          onOpenTask={onOpenTask}
        />
        <TaskColumn
          columnKey="upcoming"
          title="今後"
          count={upcoming.length}
          tasks={upcoming}
          tags={tags}
          addLabel="予定を追加"
          onAddClick={() => onAddToColumn("upcoming")}
          onToggleDone={onToggleDone}
          onToggleTimer={onToggleTimer}
          onOpenTask={onOpenTask}
        />
        <TaskColumn
          columnKey="someday"
          title="期限なし（いつかやる）"
          count={someday.length}
          tasks={someday}
          tags={tags}
          addLabel="アイデアをためる"
          onAddClick={() => onAddToColumn("someday")}
          onToggleDone={onToggleDone}
          onToggleTimer={onToggleTimer}
          onOpenTask={onOpenTask}
        />
      </div>

      <DragOverlay dropAnimation={null}>
        {activeTask && (
          <div className="rotate-1 cursor-grabbing shadow-lg">
            <TaskCard
              task={activeTask}
              tags={tags}
              onToggleDone={noop}
              onToggleTimer={noop}
              onOpen={noop}
            />
          </div>
        )}
      </DragOverlay>
    </DndContext>
  )
}
