import { TaskCard } from "@/features/tasks/components/TaskCard"
import { groupTasksForSpList } from "@/features/tasks/lib/board"
import type { Tag, Task } from "@/types"

type TaskListSpProps = {
  /** フィルタ・並び替え適用済みのタスク */
  tasks: Task[]
  tags: Tag[]
  onToggleDone: (id: string) => void
  onToggleTimer: (id: string) => void
  onOpenTask: (task: Task) => void
}

// SP：グループ見出し付きリスト（ドラッグなし。期限変更は詳細のチップで）
export function TaskListSp({ tasks, tags, onToggleDone, onToggleTimer, onOpenTask }: TaskListSpProps) {
  const groups = groupTasksForSpList(tasks)

  return (
    <div className="flex w-full flex-col gap-4 md:hidden">
      {groups.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted-foreground-soft">
          該当するタスクがありません。
        </p>
      ) : (
        groups.map((group) => (
          <div key={group.key} className="flex flex-col">
            <div className="flex items-end gap-1.5 pt-1.5 pb-0.5">
              <p className="font-serif text-[13px] text-heading">{group.label}</p>
              <p className="text-[10px] text-muted-foreground-soft">{group.tasks.length}件</p>
            </div>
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
        ))
      )}
    </div>
  )
}
