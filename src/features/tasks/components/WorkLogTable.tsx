import dayjs from "dayjs"
import { Pencil, Plus, Trash2 } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import { formatDuration, formatDurationHMS, sumCompletedDurationMs } from "@/features/tasks/lib/formatters"
import type { TimerLog } from "@/types"

type WorkLogTableProps = {
  timerLogs: TimerLog[]
  liveElapsedMs?: number
  /** 渡すと、ログの修正・削除・手入力追加ができる */
  onChangeLogs?: (logs: TimerLog[]) => void
}

type EditTarget = { index: number | "new"; start: string; end: string }

const UNDO_DURATION_MS = 5000
const DATETIME_FORMAT = "YYYY-MM-DDTHH:mm"
const INPUT_CLASS =
  "h-8 w-full min-w-0 rounded-md border border-input bg-background px-2 font-mono text-xs text-foreground outline-none focus-visible:border-ring"
const ICON_BUTTON_CLASS =
  "flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground-soft hover:bg-card hover:text-foreground"

function buildLog(start: string, end: string): TimerLog | null {
  const startedAt = dayjs(start)
  const endedAt = dayjs(end)
  if (!startedAt.isValid() || !endedAt.isValid() || !endedAt.isAfter(startedAt)) return null
  return {
    startedAt: startedAt.toDate(),
    endedAt: endedAt.toDate(),
    durationMs: endedAt.diff(startedAt),
  }
}

// 作業ログの一覧。止め忘れなどを直せるよう、各行の修正・削除と手入力の追加ができる
export function WorkLogTable({ timerLogs, liveElapsedMs = 0, onChangeLogs }: WorkLogTableProps) {
  const [editing, setEditing] = useState<EditTarget | null>(null)
  const total = sumCompletedDurationMs(timerLogs) + liveElapsedMs
  const editable = onChangeLogs !== undefined

  const startEdit = (index: number) => {
    const log = timerLogs[index]
    setEditing({
      index,
      start: dayjs(log.startedAt).format(DATETIME_FORMAT),
      end: dayjs(log.endedAt ?? new Date()).format(DATETIME_FORMAT),
    })
  }

  const startAdd = () => {
    const now = dayjs()
    setEditing({
      index: "new",
      start: now.subtract(30, "minute").format(DATETIME_FORMAT),
      end: now.format(DATETIME_FORMAT),
    })
  }

  const commitEdit = () => {
    if (!editing || !onChangeLogs) return
    const log = buildLog(editing.start, editing.end)
    if (!log) {
      toast.error("終了は開始より後の時刻にしてください")
      return
    }
    const next =
      editing.index === "new"
        ? [...timerLogs, log]
        : timerLogs.map((item, i) => (i === editing.index ? log : item))
    onChangeLogs(next)
    setEditing(null)
    toast(editing.index === "new" ? "作業ログを追加しました" : "作業ログを修正しました")
  }

  const removeLog = (index: number) => {
    if (!onChangeLogs) return
    const previous = timerLogs
    onChangeLogs(timerLogs.filter((_, i) => i !== index))
    toast("作業ログを削除しました", {
      duration: UNDO_DURATION_MS,
      action: { label: "元に戻す", onClick: () => onChangeLogs(previous) },
    })
  }

  const renderEditRow = () =>
    editing && (
      <div className="flex w-full min-w-0 flex-col gap-1.5 border-b border-border py-2">
        <label className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
          <span className="w-8 shrink-0">開始</span>
          <input
            type="datetime-local"
            value={editing.start}
            aria-label="開始"
            onChange={(event) => setEditing({ ...editing, start: event.target.value })}
            className={INPUT_CLASS}
          />
        </label>
        <label className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
          <span className="w-8 shrink-0">終了</span>
          <input
            type="datetime-local"
            value={editing.end}
            aria-label="終了"
            onChange={(event) => setEditing({ ...editing, end: event.target.value })}
            className={INPUT_CLASS}
          />
        </label>
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => setEditing(null)}
            className="rounded-md px-2.5 py-1 text-xs text-muted-foreground hover:bg-card"
          >
            キャンセル
          </button>
          <button
            type="button"
            onClick={commitEdit}
            className="rounded-md bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground hover:bg-primary/90"
          >
            {editing.index === "new" ? "追加する" : "保存する"}
          </button>
        </div>
      </div>
    )

  return (
    <div className="flex w-full min-w-0 flex-col">
      {timerLogs.length === 0 && editing?.index !== "new" ? (
        <p className="py-1 text-xs text-muted-foreground-soft">まだ作業ログがありません。</p>
      ) : (
        <div className="flex w-full py-1.5 text-xs text-muted-foreground">
          <span className="w-[36%]">開始</span>
          <span className="w-[36%]">終了</span>
          <span className="w-[16%]">時間</span>
        </div>
      )}
      {timerLogs.map((log, index) => {
        const isRunning = log.durationMs === null
        if (editing && editing.index === index) return <div key={index}>{renderEditRow()}</div>
        return (
          <div
            key={index}
            className="flex w-full items-center border-b border-border py-1 font-mono text-xs text-primary-deep"
          >
            <span className="w-[36%]">{dayjs(log.startedAt).format("MM/DD HH:mm")}</span>
            <span className="w-[36%]">{log.endedAt ? dayjs(log.endedAt).format("MM/DD HH:mm") : "--:--"}</span>
            <span className="w-[16%]">
              {isRunning ? formatDurationHMS(liveElapsedMs) : formatDuration(log.durationMs ?? 0)}
            </span>
            {editable && !isRunning && (
              <span className="flex flex-1 justify-end gap-0.5">
                <button type="button" aria-label="このログを修正" onClick={() => startEdit(index)} className={ICON_BUTTON_CLASS}>
                  <Pencil className="size-3.5" />
                </button>
                <button type="button" aria-label="このログを削除" onClick={() => removeLog(index)} className={`${ICON_BUTTON_CLASS} hover:text-stamp`}>
                  <Trash2 className="size-3.5" />
                </button>
              </span>
            )}
          </div>
        )
      })}
      {editing?.index === "new" && renderEditRow()}
      {editable && !editing && (
        <button
          type="button"
          onClick={startAdd}
          className="flex items-center gap-1 self-start py-1.5 text-xs text-primary-deep hover:underline"
        >
          <Plus className="size-3.5" />
          手入力で追加
        </button>
      )}
      <div className="flex w-full items-center pt-2">
        <span className="text-[13px] text-primary-deep">累計作業時間</span>
        <span className="mx-2.5 h-px flex-1 bg-border" />
        <span className="font-mono text-base font-medium text-primary-deep">{formatDuration(total)}</span>
      </div>
    </div>
  )
}
