import dayjs, { type Dayjs } from "dayjs"
import { useEffect, useState } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"

import { Button } from "@/components/ui/button"
import { EmptyState } from "@/components/ui/empty-state"
import { Skeleton } from "@/components/ui/skeleton"
import { DoneTaskList } from "@/features/tasks/components/DoneTaskList"
import { KanbanBoard } from "@/features/tasks/components/KanbanBoard"
import { MoveToDateDialog } from "@/features/tasks/components/MoveToDateDialog"
import { TaskListSp } from "@/features/tasks/components/TaskListSp"
import { TaskModal } from "@/features/tasks/components/TaskModal"
import { TaskQuickAdd } from "@/features/tasks/components/TaskQuickAdd"
import { TaskToolbar } from "@/features/tasks/components/TaskToolbar"
import { useTags } from "@/features/tasks/hooks/useTags"
import { useTaskRemoval } from "@/features/tasks/hooks/useTaskRemoval"
import { useTasks } from "@/features/tasks/hooks/useTasks"
import type { BoardColumnKey } from "@/features/tasks/lib/board"
import {
  filterTasks,
  groupDoneByDate,
  sortTasks,
  type TaskFilter,
  type TaskSort,
} from "@/features/tasks/lib/taskFilters"
import { useMediaQuery } from "@/hooks/useMediaQuery"
import type { Task } from "@/types"

// モーダルはIDだけを持ち、表示するタスクは常に最新データから引く（計測状態などが追従する）
type ModalState = { taskId: string | null; defaultDueDate: Date | null }

const COLUMN_DEFAULT_DUE_DATE: Record<BoardColumnKey, () => Date | null> = {
  today: () => dayjs().startOf("day").toDate(),
  upcoming: () => dayjs().add(1, "day").startOf("day").toDate(),
  someday: () => null,
}

// 期限に時刻が設定されていれば、日付を変えても時刻は引き継ぐ
function withTimeOf(day: Dayjs, source: Date | null): Date {
  if (!source) return day.toDate()
  const from = dayjs(source)
  return day.hour(from.hour()).minute(from.minute()).toDate()
}

export function TasksPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { data, isLoading, error, retry, addTask, updateTask, toggleDone, toggleTimer } = useTasks()
  const { data: tags, addTag } = useTags()
  const removeWithUndo = useTaskRemoval()
  const isDesktop = useMediaQuery("(min-width: 768px)")
  const [modal, setModal] = useState<ModalState | null>(null)
  const [moveTarget, setMoveTarget] = useState<Task | null>(null)
  const [filter, setFilter] = useState<TaskFilter>("all")
  const [sort, setSort] = useState<TaskSort>("created")

  const visibleTasks = sortTasks(filterTasks(data, filter), sort)
  const modalTask = modal?.taskId ? (data.find((t) => t.id === modal.taskId) ?? null) : null
  // 開いていたタスクが（別端末などで）削除されたらモーダルも閉じる
  const isModalOpen = modal !== null && (modal.taskId === null || modalTask !== null)

  const handleOpenTask = (task: Task) => {
    if (isDesktop) {
      setModal({ taskId: task.id, defaultDueDate: null })
    } else {
      navigate(`/tasks/${task.id}`)
    }
  }

  const openCreateModal = (defaultDueDate: Date | null = null) => {
    setModal({ taskId: null, defaultDueDate })
  }

  // ショートカット n（/tasks?new=1）で新規作成モーダルを開く
  useEffect(() => {
    if (searchParams.get("new") === "1") {
      setModal({ taskId: null, defaultDueDate: null })
      setSearchParams({}, { replace: true })
    }
  }, [searchParams, setSearchParams])

  // 列間ドラッグ＝期限変更（今日: dueDate=今日 ／ 期限なし: null ／ 今後: 日付を選ぶ）
  const handleMoveTask = (taskId: string, column: BoardColumnKey) => {
    const task = data.find((t) => t.id === taskId)
    if (!task) return
    if (column === "today") {
      updateTask(taskId, { dueDate: withTimeOf(dayjs().startOf("day"), task.dueDate) })
    } else if (column === "someday") {
      updateTask(taskId, { dueDate: null })
    } else {
      setMoveTarget(task)
    }
  }

  const quickAdd = <TaskQuickAdd tags={tags} onAdd={addTask} onCreateTag={addTag} />

  const taskModal = (
    <TaskModal
      open={isModalOpen}
      task={modalTask}
      defaultDueDate={modal?.defaultDueDate ?? null}
      tags={tags}
      onOpenChange={(open) => {
        if (!open) setModal(null)
      }}
      onCreate={addTask}
      onSave={updateTask}
      onDelete={removeWithUndo}
      onToggleTimer={toggleTimer}
      onCreateTag={addTag}
    />
  )

  if (isLoading) {
    return (
      <div className="flex w-full flex-col gap-4 px-4 py-5 md:px-9 md:py-7">
        <Skeleton className="h-7 w-32" />
        <Skeleton className="h-11 w-full rounded-md" />
        <div className="grid w-full grid-cols-1 gap-4 md:grid-cols-3">
          <Skeleton className="h-64 w-full rounded-lg" />
          <Skeleton className="h-64 w-full rounded-lg" />
          <Skeleton className="h-64 w-full rounded-lg" />
        </div>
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

  if (data.length === 0) {
    return (
      <div className="flex w-full flex-col gap-4 px-4 py-5 md:px-9 md:py-7">
        {quickAdd}
        <EmptyState
          title="タスクがまだありません"
          description="上の入力欄に書いて Enter、または「＋新しいタスク」から追加できます。"
          action={
            <Button type="button" onClick={() => openCreateModal()}>
              ＋ 新しいタスク
            </Button>
          }
        />
        {taskModal}
      </div>
    )
  }

  return (
    <div className="flex w-full flex-col gap-4 px-4 py-5 md:px-9 md:py-7">
      <div className="hidden items-center gap-3 md:flex">
        <h1 className="font-serif text-[26px] text-heading">タスク</h1>
        <p className="text-[13px] text-muted-foreground-soft">全 {data.length}件</p>
        <span className="h-px flex-1 bg-border" />
        <p className="text-[13px] text-muted-foreground-soft">カードをドラッグすると期限が変わります</p>
        <Button
          type="button"
          onClick={() => openCreateModal()}
          title="ショートカット: n"
          className="h-[46px] shrink-0 rounded-[6px] bg-primary px-6 text-[15px] font-medium text-primary-foreground hover:bg-primary/90"
        >
          ＋ 新しいタスク
        </Button>
      </div>
      <div className="flex items-center gap-2 md:hidden">
        <h1 className="font-serif text-xl text-heading">タスク</h1>
        <span className="h-px flex-1 bg-border" />
        <Button
          type="button"
          onClick={() => openCreateModal()}
          className="h-9 shrink-0 rounded-[6px] bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          ＋ 追加
        </Button>
      </div>

      {quickAdd}

      <TaskToolbar filter={filter} sort={sort} onFilterChange={setFilter} onSortChange={setSort} />

      {filter === "done" ? (
        <DoneTaskList
          groups={groupDoneByDate(visibleTasks)}
          tags={tags}
          onToggleDone={toggleDone}
          onToggleTimer={toggleTimer}
          onOpenTask={handleOpenTask}
        />
      ) : (
        <KanbanBoard
          tasks={visibleTasks}
          tags={tags}
          onToggleDone={toggleDone}
          onToggleTimer={toggleTimer}
          onOpenTask={handleOpenTask}
          onAddToColumn={(column) => openCreateModal(COLUMN_DEFAULT_DUE_DATE[column]())}
          onMoveTask={handleMoveTask}
        />
      )}

      <TaskListSp
        tasks={visibleTasks}
        tags={tags}
        onToggleDone={toggleDone}
        onToggleTimer={toggleTimer}
        onOpenTask={handleOpenTask}
      />

      {taskModal}

      <MoveToDateDialog
        open={moveTarget !== null}
        taskTitle={moveTarget?.title ?? ""}
        onOpenChange={(open) => {
          if (!open) setMoveTarget(null)
        }}
        onConfirm={(date) => {
          if (moveTarget) updateTask(moveTarget.id, { dueDate: withTimeOf(dayjs(date), moveTarget.dueDate) })
          setMoveTarget(null)
        }}
      />
    </div>
  )
}
