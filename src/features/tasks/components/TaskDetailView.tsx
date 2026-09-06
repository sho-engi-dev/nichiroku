import dayjs from "dayjs"
import { useState } from "react"
import { Link, useNavigate } from "react-router-dom"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { ChipToggleGroup } from "@/features/tasks/components/ChipToggleGroup"
import { DueDateField } from "@/features/tasks/components/DueDateField"
import { PlayButton } from "@/features/tasks/components/PlayButton"
import { PriorityChip } from "@/features/tasks/components/PriorityChip"
import { StatusBadge } from "@/features/tasks/components/StatusBadge"
import { SubtaskList } from "@/features/tasks/components/SubtaskList"
import { TagChip } from "@/features/tasks/components/TagChip"
import { TagMultiSelect } from "@/features/tasks/components/TagMultiSelect"
import { WorkLogTable } from "@/features/tasks/components/WorkLogTable"
import { useElapsedTime } from "@/features/tasks/hooks/useElapsedTime"
import {
  formatDueDate,
  formatDuration,
  formatDurationHMS,
  isTimerRunning,
  sumCompletedDurationMs,
} from "@/features/tasks/lib/formatters"
import type { Priority, RecurrenceRule, Subtask, Tag, Task, TaskStatus } from "@/types"

type RecurrenceValue = "none" | RecurrenceRule["frequency"]

const RECURRENCE_OPTIONS: { value: RecurrenceValue; label: string }[] = [
  { value: "none", label: "なし" },
  { value: "daily", label: "毎日" },
  { value: "weekly", label: "毎週" },
  { value: "monthly", label: "毎月" },
]

const RECURRENCE_LABEL: Record<RecurrenceValue, string> = {
  none: "なし",
  daily: "毎日",
  weekly: "毎週",
  monthly: "毎月",
}

function InfoRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex w-full items-center gap-3 py-2">
      <span className="shrink-0 text-[13px] text-muted-foreground">{label}</span>
      <span className="h-px flex-1 bg-border" />
      <span className="shrink-0 text-[13px] text-foreground">{children}</span>
    </div>
  )
}

type TaskDetailViewProps = {
  task: Task
  tags: Tag[]
  onSave: (id: string, patch: Partial<Task>) => void
  onDelete: (task: Task) => void
  onToggleTimer: (id: string) => void
  onCreateTag?: (name: string) => string | null
}

export function TaskDetailView({
  task,
  tags,
  onSave,
  onDelete,
  onToggleTimer,
  onCreateTag,
}: TaskDetailViewProps) {
  const navigate = useNavigate()
  const [dueDate, setDueDate] = useState<Date | null>(task.dueDate)
  const [recurrence, setRecurrence] = useState<RecurrenceValue>(task.recurrence?.frequency ?? "none")
  const [status, setStatus] = useState<TaskStatus>(task.status)
  const [priority, setPriority] = useState<Priority>(task.priority ?? "medium")
  const [tagIds, setTagIds] = useState<string[]>(task.tags)
  const [subtasks, setSubtasks] = useState<Subtask[]>(task.subtasks)
  const [description, setDescription] = useState(task.description)
  const [deleteOpen, setDeleteOpen] = useState(false)

  const running = isTimerRunning(task.timerLogs)
  const runningLog = task.timerLogs.find((log) => log.endedAt === null) ?? null
  const liveElapsedMs = useElapsedTime(running ? (runningLog?.startedAt ?? null) : null)
  const completedMs = sumCompletedDurationMs(task.timerLogs)
  const totalMs = completedMs + liveElapsedMs
  const selectedTags = tagIds
    .map((id) => tags.find((t) => t.id === id))
    .filter((t): t is Tag => Boolean(t))

  const buildPatch = (extra: Partial<Task> = {}): Partial<Task> => ({
    dueDate,
    recurrence: recurrence === "none" ? null : { frequency: recurrence, daysOfWeek: null },
    status,
    priority,
    tags: tagIds,
    subtasks,
    description,
    ...extra,
  })

  const handleSave = () => onSave(task.id, buildPatch())

  const confirmDelete = () => {
    setDeleteOpen(false)
    onDelete(task)
    navigate("/tasks")
  }

  const handleComplete = () => {
    const now = new Date()
    setStatus("done")
    onSave(task.id, buildPatch({ status: "done", completedAt: task.completedAt ?? now }))
  }

  return (
    <div className="mx-auto flex w-full max-w-[1180px] flex-col gap-6 px-4 py-6 md:px-10 md:py-8">
      <div className="hidden items-center gap-1.5 text-[13px] text-muted-foreground-soft md:flex">
        <Link to="/tasks" className="hover:text-foreground">〈 タスク</Link>
      </div>
      <div className="flex items-center justify-between md:hidden">
        <Link to="/tasks" className="text-sm text-muted-foreground-soft">〈 タスク</Link>
        <button type="button" onClick={() => setDeleteOpen(true)} className="text-sm text-stamp">
          削除
        </button>
      </div>

      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <h1 className="font-serif text-2xl break-words text-foreground md:text-[28px]">{task.title}</h1>
        <div className="hidden shrink-0 gap-2.5 md:flex">
          <Button
            type="button"
            variant="outline"
            onClick={() => setDeleteOpen(true)}
            className="h-[46px] rounded-[6px] border-input px-6 text-[15px] font-medium text-primary-deep"
          >
            削除する
          </Button>
          <Button
            type="button"
            onClick={handleComplete}
            disabled={status === "done"}
            className="h-[46px] rounded-[6px] bg-primary px-6 text-[15px] font-medium text-primary-foreground hover:bg-primary/90"
          >
            完了にする
          </Button>
        </div>
      </div>

      <div className="hidden flex-wrap items-center gap-3 md:flex">
        <StatusBadge status={status} />
        <PriorityChip priority={priority} />
        {selectedTags.map((tag) => (
          <TagChip key={tag.id} label={tag.name} />
        ))}
        <span className="text-[13px] text-muted-foreground">期限：{formatDueDate(dueDate).label}</span>
        <span className="text-[13px] text-muted-foreground">繰り返し：{RECURRENCE_LABEL[recurrence]}</span>
      </div>

      <div className="grid w-full grid-cols-1 gap-6 md:grid-cols-[1fr_340px]">
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-4 md:hidden">
            <div className="flex flex-col gap-1.5">
              <p className="text-xs text-muted-foreground-soft">期限</p>
              <DueDateField value={dueDate} onChange={setDueDate} />
            </div>
            <div className="flex flex-col gap-1.5">
              <p className="text-xs text-muted-foreground-soft">繰り返し</p>
              <ChipToggleGroup options={RECURRENCE_OPTIONS} value={recurrence} onChange={setRecurrence} />
            </div>
            <div className="flex gap-3">
              <div className="flex flex-1 flex-col gap-1.5">
                <p className="text-xs text-muted-foreground-soft">ステータス</p>
                <Select value={status} onValueChange={(v) => setStatus(v as TaskStatus)}>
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
              <div className="flex flex-1 flex-col gap-1.5">
                <p className="text-xs text-muted-foreground-soft">優先度</p>
                <Select value={priority} onValueChange={(v) => setPriority(v as Priority)}>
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
            </div>
            <div className="flex flex-col gap-1.5">
              <p className="text-xs text-muted-foreground-soft">タグ</p>
              <TagMultiSelect
                tags={tags}
                selectedIds={tagIds}
                onChange={setTagIds}
                onCreateTag={onCreateTag}
              />
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <p className="text-sm font-medium text-foreground">メモ</p>
            <Textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="メモを入力…"
              className="min-h-20 resize-none rounded-lg border-input bg-card text-sm"
            />
          </div>

          <SubtaskList subtasks={subtasks} onChange={setSubtasks} />

          <div className="flex min-w-0 flex-col gap-3 overflow-hidden rounded-[10px] bg-accent-soft p-4">
            <div className="flex flex-wrap items-center gap-3.5">
              <PlayButton isRunning={running} onClick={() => onToggleTimer(task.id)} />
              <span className="font-mono text-2xl font-medium text-primary-deep">
                {running ? formatDurationHMS(totalMs) : formatDuration(totalMs)}
              </span>
              {running && <span className="text-[13px] text-primary-deep">計測中</span>}
            </div>
            <WorkLogTable
              timerLogs={task.timerLogs}
              liveElapsedMs={running ? liveElapsedMs : 0}
              onChangeLogs={(logs) => onSave(task.id, { timerLogs: logs })}
            />
          </div>
        </div>

        <div className="hidden flex-col gap-4 md:flex">
          <div className="flex flex-col gap-0.5 rounded-lg border border-border bg-card px-4 py-3">
            <p className="pb-2 text-sm font-medium text-foreground">詳細情報</p>
            <InfoRow label="ステータス">
              <StatusBadge status={status} />
            </InfoRow>
            <InfoRow label="優先度">
              <PriorityChip priority={priority} />
            </InfoRow>
            <InfoRow label="期限">{formatDueDate(dueDate).label}</InfoRow>
            <InfoRow label="繰り返し">{RECURRENCE_LABEL[recurrence]}</InfoRow>
            <InfoRow label="タグ">
              {selectedTags.length > 0 ? (
                <span className="flex flex-wrap justify-end gap-1">
                  {selectedTags.map((tag) => (
                    <TagChip key={tag.id} label={tag.name} />
                  ))}
                </span>
              ) : (
                "—"
              )}
            </InfoRow>
            <InfoRow label="作成日">{dayjs(task.createdAt).format("M/D")}</InfoRow>
            <InfoRow label="累計作業時間">{formatDuration(totalMs)}</InfoRow>
          </div>

          <div className="flex items-start gap-3 rounded-lg bg-accent-soft px-4 py-3.5">
            <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full border-[1.5px] border-stamp text-xs text-stamp">
              済
            </span>
            <p className="text-[13px] leading-relaxed text-primary-deep">
              完了にすると、今日の日報の「やったこと」に作業時間つきで自動追加されます。
            </p>
          </div>
        </div>
      </div>

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>タスクを削除しますか？</DialogTitle>
            <DialogDescription>
              「{task.title}」を削除します。作業ログも一緒に消えます（5秒間は元に戻せます）。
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

      <div className="flex justify-end">
        <Button
          type="button"
          onClick={handleSave}
          className="h-11 w-full rounded-[6px] bg-primary text-[15px] font-medium text-primary-foreground hover:bg-primary/90 md:w-auto md:px-8"
        >
          保存する
        </Button>
      </div>
    </div>
  )
}
