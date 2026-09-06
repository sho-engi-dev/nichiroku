import { useEffect, useState } from "react"
import { Link } from "react-router-dom"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { ChipToggleGroup } from "@/features/tasks/components/ChipToggleGroup"
import { DueDateField } from "@/features/tasks/components/DueDateField"
import { PlayButton } from "@/features/tasks/components/PlayButton"
import { SubtaskList } from "@/features/tasks/components/SubtaskList"
import { TagMultiSelect } from "@/features/tasks/components/TagMultiSelect"
import { WorkLogTable } from "@/features/tasks/components/WorkLogTable"
import { useElapsedTime } from "@/features/tasks/hooks/useElapsedTime"
import type { NewTaskInput } from "@/features/tasks/hooks/useTasks"
import {
  formatDuration,
  formatDurationHMS,
  isTimerRunning,
  sumCompletedDurationMs,
} from "@/features/tasks/lib/formatters"
import { cn } from "@/lib/utils"
import type { Priority, RecurrenceRule, Subtask, Tag, Task, TaskStatus } from "@/types"

type RecurrenceValue = "none" | RecurrenceRule["frequency"]

const RECURRENCE_OPTIONS: { value: RecurrenceValue; label: string }[] = [
  { value: "none", label: "なし" },
  { value: "daily", label: "毎日" },
  { value: "weekly", label: "毎週" },
  { value: "monthly", label: "毎月" },
]

type TaskModalProps = {
  open: boolean
  task: Task | null
  defaultDueDate?: Date | null
  tags: Tag[]
  onOpenChange: (open: boolean) => void
  onCreate: (input: NewTaskInput) => void
  onSave?: (id: string, patch: Partial<Task>) => void
  onDelete?: (task: Task) => void
  onToggleTimer?: (id: string) => void
  /** タグ欄からその場でタグを作る */
  onCreateTag?: (name: string) => string | null
}

export function TaskModal({
  open,
  task,
  defaultDueDate = null,
  tags,
  onOpenChange,
  onCreate,
  onSave,
  onDelete,
  onToggleTimer,
  onCreateTag,
}: TaskModalProps) {
  const isCreate = task === null

  const [title, setTitle] = useState("")
  const [dueDate, setDueDate] = useState<Date | null>(null)
  const [recurrence, setRecurrence] = useState<RecurrenceValue>("none")
  const [status, setStatus] = useState<TaskStatus>("todo")
  const [priority, setPriority] = useState<Priority>("medium")
  const [tagIds, setTagIds] = useState<string[]>([])
  const [subtasks, setSubtasks] = useState<Subtask[]>([])
  const [titleError, setTitleError] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    if (task) {
      setTitle(task.title)
      setDueDate(task.dueDate)
      setRecurrence(task.recurrence?.frequency ?? "none")
      setStatus(task.status)
      setPriority(task.priority ?? "medium")
      setTagIds(task.tags)
      setSubtasks(task.subtasks)
    } else {
      setTitle("")
      setDueDate(defaultDueDate)
      setRecurrence("none")
      setStatus("todo")
      setPriority("medium")
      setTagIds([])
      setSubtasks([])
    }
    setTitleError(false)
  }, [open, task, defaultDueDate])

  const running = task ? isTimerRunning(task.timerLogs) : false
  const runningLog = task?.timerLogs.find((log) => log.endedAt === null) ?? null
  const liveElapsedMs = useElapsedTime(running ? (runningLog?.startedAt ?? null) : null)

  if (!open) return null

  const completedMs = task ? sumCompletedDurationMs(task.timerLogs) : 0
  const totalMs = completedMs + liveElapsedMs

  const handleSave = () => {
    if (!title.trim()) {
      setTitleError(true)
      return
    }
    const recurrenceValue =
      recurrence === "none" ? null : { frequency: recurrence, daysOfWeek: null }

    if (isCreate) {
      onCreate({
        title: title.trim(),
        dueDate,
        recurrence: recurrenceValue,
        status,
        priority,
        tags: tagIds,
        subtasks,
      })
    } else if (task) {
      onSave?.(task.id, {
        title: title.trim(),
        dueDate,
        recurrence: recurrenceValue,
        status,
        priority,
        tags: tagIds,
        subtasks,
        completedAt: status === "done" ? (task.completedAt ?? new Date()) : null,
      })
    }
    onOpenChange(false)
  }

  const confirmDelete = () => {
    if (!task) return
    setDeleteOpen(false)
    onDelete?.(task)
    onOpenChange(false)
  }

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] w-full max-w-[680px] gap-[15px] overflow-y-auto rounded-[14px] px-[30px] py-6">
        <DialogTitle className="sr-only">{isCreate ? "新しいタスク" : `${task.title} の詳細`}</DialogTitle>

        {!isCreate && task && (
          <div className="flex w-full items-center pr-6">
            <Link
              to={`/tasks/${task.id}`}
              className="shrink-0 text-[13px] tracking-[1px] text-muted-foreground-soft hover:text-primary-deep hover:underline"
            >
              タスクの詳細
            </Link>
          </div>
        )}

        <div className="flex w-full flex-col gap-1.5">
          <Input
            value={title}
            onChange={(event) => {
              setTitle(event.target.value)
              if (titleError) setTitleError(false)
            }}
            placeholder="タスク名を入力"
            autoFocus={isCreate}
            className={cn(
              "h-auto rounded-lg border-input bg-background px-3.5 py-2.5 text-lg font-medium text-foreground",
              titleError && "border-destructive",
            )}
          />
          {titleError && <p className="text-xs text-destructive">タイトルを入力してください</p>}
        </div>

        <div className="flex w-full flex-col gap-1.5">
          <p className="text-xs text-muted-foreground-soft">期限</p>
          <DueDateField value={dueDate} onChange={setDueDate} />
        </div>

        <div className="flex w-full flex-col gap-1.5">
          <p className="text-xs text-muted-foreground-soft">繰り返し</p>
          <ChipToggleGroup options={RECURRENCE_OPTIONS} value={recurrence} onChange={setRecurrence} />
        </div>

        <div className="flex w-full flex-wrap gap-3">
          <div className="flex min-w-[160px] flex-1 flex-col gap-1.5">
            <p className="text-xs text-muted-foreground-soft">ステータス</p>
            <Select value={status} onValueChange={(value) => setStatus(value as TaskStatus)}>
              <SelectTrigger className="w-full rounded-md border-input bg-card px-3 py-2 text-[13px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todo">未着手</SelectItem>
                <SelectItem value="in_progress">進行中</SelectItem>
                <SelectItem value="done">完了</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex min-w-[160px] flex-1 flex-col gap-1.5">
            <p className="text-xs text-muted-foreground-soft">優先度</p>
            <Select value={priority} onValueChange={(value) => setPriority(value as Priority)}>
              <SelectTrigger className="w-full rounded-md border-input bg-card px-3 py-2 text-[13px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="high">高</SelectItem>
                <SelectItem value="medium">中</SelectItem>
                <SelectItem value="low">低</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex min-w-[160px] flex-1 flex-col gap-1.5">
            <p className="text-xs text-muted-foreground-soft">タグ</p>
            <TagMultiSelect
              tags={tags}
              selectedIds={tagIds}
              onChange={setTagIds}
              onCreateTag={onCreateTag}
            />
          </div>
        </div>

        <SubtaskList subtasks={subtasks} onChange={setSubtasks} />

        {!isCreate && task && (
          <div className="flex w-full min-w-0 flex-col gap-2.5 overflow-hidden rounded-[10px] bg-accent-soft px-4.5 py-4">
            <div className="flex w-full items-center gap-3.5">
              <PlayButton isRunning={running} onClick={() => onToggleTimer?.(task.id)} size={22} />
              <span className="font-mono text-2xl font-medium text-primary-deep">
                {running ? formatDurationHMS(totalMs) : formatDuration(totalMs)}
              </span>
              {running && <span className="text-[13px] text-primary-deep">計測中</span>}
            </div>
            <WorkLogTable
              timerLogs={task.timerLogs}
              liveElapsedMs={running ? liveElapsedMs : 0}
              onChangeLogs={(logs) => onSave?.(task.id, { timerLogs: logs })}
            />
          </div>
        )}

        <div className="flex w-full items-center gap-2.5 pt-1">
          {!isCreate && (
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteOpen(true)}
              className="h-[42px] rounded-[6px] border-stamp px-[22px] text-[15px] font-medium text-stamp hover:bg-stamp/10"
            >
              削除する
            </Button>
          )}
          <span className="h-px flex-1 bg-border" />
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="h-[42px] rounded-[6px] border-input px-[22px] text-[15px] font-medium text-primary-deep"
          >
            {isCreate ? "キャンセル" : "閉じる"}
          </Button>
          <Button
            type="button"
            onClick={handleSave}
            className="h-[42px] rounded-[6px] bg-primary px-[22px] text-[15px] font-medium text-primary-foreground hover:bg-primary/90"
          >
            {isCreate ? "作成する" : "保存する"}
          </Button>
        </div>

        <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>タスクを削除しますか？</DialogTitle>
              <DialogDescription>
                「{task?.title}」を削除します。作業ログも一緒に消えます（5秒間は元に戻せます）。
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDeleteOpen(false)}>
                キャンセル
              </Button>
              <Button type="button" variant="destructive" onClick={confirmDelete}>
                削除する
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </DialogContent>
    </Dialog>
  )
}
