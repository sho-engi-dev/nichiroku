import dayjs from "dayjs"
import { Link } from "react-router-dom"

import { Checkbox } from "@/components/ui/checkbox"
import { PlayButton } from "@/features/tasks/components/PlayButton"
import { PriorityChip } from "@/features/tasks/components/PriorityChip"
import { TagChip } from "@/features/tasks/components/TagChip"
import { TaskQuickAdd } from "@/features/tasks/components/TaskQuickAdd"
import type { NewTaskInput } from "@/features/tasks/hooks/useTasks"
import { formatDueDate, isTimerRunning } from "@/features/tasks/lib/formatters"
import { cn } from "@/lib/utils"
import type { HabitStreakInfo, Tag, Task } from "@/types"

type TodayTasksProps = {
  tasks: Task[]
  overdueTasks: Task[]
  habitTasks: Task[]
  habitStreaks: HabitStreakInfo[]
  tags: Tag[]
  onToggleDone: (id: string) => void
  onToggleTimer: (id: string) => void
  onQuickAdd: (input: NewTaskInput) => void
  onCreateTag: (name: string) => string | null
}

function HabitDots({ days }: { days: boolean[] }) {
  return (
    <div className="flex h-[9px] items-center gap-1.5">
      {days.map((done, i) => (
        <span
          key={i}
          className={cn("size-[7px] rounded-full", done ? "bg-done" : "bg-border")}
        />
      ))}
    </div>
  )
}

export function TodayTasks({
  tasks,
  overdueTasks,
  habitTasks,
  habitStreaks,
  tags,
  onToggleDone,
  onToggleTimer,
  onQuickAdd,
  onCreateTag,
}: TodayTasksProps) {
  const tagNameById = new Map(tags.map((t) => [t.id, t.name]))
  const today = dayjs().startOf("day").toDate()
  const streakByTaskId = new Map(habitStreaks.map((h) => [h.taskId, h]))

  return (
    <div className="flex w-full flex-col rounded-[10px] border border-border bg-card px-5 pt-2 pb-3.5 shadow-[0px_2px_6px_0px_rgba(61,74,92,0.08)] md:px-6">
      <div className="flex items-center justify-between gap-2.5 border-b border-border py-2.5">
        <div className="flex items-center gap-2.5">
          <p className="text-[17px] font-medium text-foreground">今日のタスク</p>
          <p className="text-[13px] text-muted-foreground-soft">残り {tasks.length}件</p>
        </div>
        <Link to="/tasks" className="text-[13px] text-primary-deep underline underline-offset-2">
          すべて見る
        </Link>
      </div>
      {overdueTasks.length > 0 && (
        <div className="flex items-center gap-2 border-b border-border py-2">
          <p className="text-xs font-medium text-stamp">期限切れ {overdueTasks.length}件</p>
          <p className="text-[11px] text-muted-foreground-soft">今日やるか、期限を変えましょう</p>
        </div>
      )}
      {tasks.length === 0 && overdueTasks.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground-soft">
          今日のタスクはすべて完了しました。
        </p>
      ) : (
        [...overdueTasks, ...tasks].map((task) => {
          const due = formatDueDate(task.dueDate)
          const running = isTimerRunning(task.timerLogs)
          const tagName = task.tags[0] ? tagNameById.get(task.tags[0]) : undefined
          return (
            <div
              key={task.id}
              className="flex items-center justify-between gap-3.5 border-b border-border py-[15px] last:border-b-0"
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <PlayButton isRunning={running} onClick={() => onToggleTimer(task.id)} />
                <Checkbox checked={false} onCheckedChange={() => onToggleDone(task.id)} />
                <Link
                  to={`/tasks/${task.id}`}
                  className="line-clamp-2 min-w-0 break-words text-[15px] text-foreground hover:underline"
                >
                  {task.title}
                </Link>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {tagName && <TagChip label={tagName} className="hidden sm:inline-flex" />}
                {task.priority && <PriorityChip priority={task.priority} />}
                <span
                  className={cn(
                    "w-[66px] shrink-0 text-right text-[13px]",
                    due.hasTime ? "text-stamp" : "text-muted-foreground-soft",
                  )}
                >
                  {due.label}
                </span>
              </div>
            </div>
          )
        })
      )}

      {habitTasks.length > 0 && (
        <>
          <div className="flex items-center gap-2.5 border-b border-border py-2.5 pt-4">
            <p className="text-[17px] font-medium text-foreground">毎日の習慣</p>
            <p className="text-xs text-muted-foreground-soft">直近7日の記録</p>
          </div>
          {habitTasks.map((task) => {
            const running = isTimerRunning(task.timerLogs)
            const isDone = task.status === "done"
            const streak = streakByTaskId.get(task.id)
            // 直近7日の記録に「今日」の実績（実タスクの完了状態）を反映する
            const days = streak ? [...streak.last7Days.slice(0, 6), isDone] : Array(7).fill(isDone)
            return (
              <div
                key={task.id}
                className="flex items-center justify-between gap-3.5 border-b border-border py-[15px] last:border-b-0"
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <PlayButton isRunning={running} onClick={() => onToggleTimer(task.id)} />
                  <Checkbox checked={isDone} onCheckedChange={() => onToggleDone(task.id)} />
                  <p
                    className={cn(
                      "min-w-0 truncate text-[15px]",
                      isDone ? "text-muted-foreground-soft line-through" : "text-foreground",
                    )}
                  >
                    {task.title}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <HabitDots days={days} />
                  <span className="w-[86px] shrink-0 text-right text-xs text-done">
                    {streak?.streakLabel ?? (isDone ? "本日実施" : "")}
                  </span>
                </div>
              </div>
            )
          })}
        </>
      )}

      <TaskQuickAdd
        tags={tags}
        defaultDueDate={today}
        placeholder="今日やることを追加… （例：提案資料 #仕事 !高）"
        onAdd={onQuickAdd}
        onCreateTag={onCreateTag}
        className="pt-3.5"
      />
    </div>
  )
}
