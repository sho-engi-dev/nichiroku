import { EmptyState } from "@/components/ui/empty-state"
import { TaskCard } from "@/features/tasks/components/TaskCard"
import type { DoneGroup } from "@/features/tasks/lib/taskFilters"
import type { Tag, Task } from "@/types"

type DoneTaskListProps = {
  groups: DoneGroup[]
  tags: Tag[]
  onToggleDone: (id: string) => void
  onToggleTimer: (id: string) => void
  onOpenTask: (task: Task) => void
}

// PC のフィルタ「完了」: カンバンではなく、完了日ごとのリストで見せる
export function DoneTaskList({ groups, tags, onToggleDone, onToggleTimer, onOpenTask }: DoneTaskListProps) {
  if (groups.length === 0) {
    return (
      <div className="hidden md:block">
        <EmptyState title="完了したタスクはまだありません" description="タスクを完了すると、ここに日付ごとに並びます。" />
      </div>
    )
  }

  return (
    <div className="hidden w-full flex-col gap-5 md:flex">
      {groups.map((group) => (
        <section key={group.dateStr} className="flex flex-col gap-2.5 rounded-[10px] bg-surface-muted p-3.5">
          <div className="flex items-end gap-2 px-0.5">
            <p className="font-serif text-[15px] text-heading">{group.label}</p>
            <p className="text-xs text-muted-foreground-soft">{group.tasks.length}件</p>
            <span className="h-px flex-1 bg-border" />
          </div>
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 lg:grid-cols-3">
            {group.tasks.map((task) => (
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
        </section>
      ))}
    </div>
  )
}
