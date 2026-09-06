import { useParams } from "react-router-dom"

import { Button } from "@/components/ui/button"
import { EmptyState } from "@/components/ui/empty-state"
import { Skeleton } from "@/components/ui/skeleton"
import { TaskDetailView } from "@/features/tasks/components/TaskDetailView"
import { useTags } from "@/features/tasks/hooks/useTags"
import { useTaskRemoval } from "@/features/tasks/hooks/useTaskRemoval"
import { useTasks } from "@/features/tasks/hooks/useTasks"

export function TaskDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { data, isLoading, error, retry, updateTask, toggleTimer } = useTasks()
  const { data: tags, addTag } = useTags()
  const removeWithUndo = useTaskRemoval()
  const task = data.find((t) => t.id === id)

  if (isLoading) {
    return (
      <div className="flex w-full flex-col gap-5 px-4 py-5 md:px-9 md:py-7">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-40 w-full rounded-lg" />
        <Skeleton className="h-56 w-full rounded-lg" />
      </div>
    )
  }

  if (error) {
    return (
      <EmptyState
        title="読み込みに失敗しました"
        description={error}
        action={
          <Button type="button" variant="outline" onClick={retry}>
            再試行
          </Button>
        }
      />
    )
  }

  if (!task) {
    return (
      <EmptyState
        title="タスクが見つかりません"
        description="削除されたか、URLが正しくない可能性があります。"
      />
    )
  }

  return (
    <TaskDetailView
      key={task.id}
      task={task}
      tags={tags}
      onSave={updateTask}
      onDelete={removeWithUndo}
      onToggleTimer={toggleTimer}
      onCreateTag={addTag}
    />
  )
}
