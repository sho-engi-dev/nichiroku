import { useCallback } from "react"
import { toast } from "sonner"

import { useTasks } from "@/features/tasks/hooks/useTasks"
import type { Task } from "@/types"

const UNDO_DURATION_MS = 5000

// タスク削除（確認はコンポーネント側の Dialog で行う）。5秒間は「元に戻す」で復元できる
export function useTaskRemoval() {
  const { removeTask, restoreTask } = useTasks()
  return useCallback(
    (task: Task) => {
      removeTask(task.id)
      toast("削除しました", {
        duration: UNDO_DURATION_MS,
        action: { label: "元に戻す", onClick: () => restoreTask(task) },
      })
    },
    [removeTask, restoreTask],
  )
}
