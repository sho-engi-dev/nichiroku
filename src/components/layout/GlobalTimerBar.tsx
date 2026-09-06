import { RunningTimerBar } from "@/features/tasks/components/RunningTimerBar"
import { useTasks } from "@/features/tasks/hooks/useTasks"

// どの画面にいても計測中のタスクが分かり、その場で停止できる（ヘッダー直下に表示）
export function GlobalTimerBar() {
  const { data: tasks, toggleTimer } = useTasks()
  const runningTask = tasks.find((task) => task.timerLogs.some((log) => log.endedAt === null))
  const runningLog = runningTask?.timerLogs.find((log) => log.endedAt === null)
  if (!runningTask || !runningLog) return null

  return (
    <div className="shrink-0 px-4 pt-3 md:px-9">
      <RunningTimerBar
        taskId={runningTask.id}
        taskTitle={runningTask.title}
        startedAt={runningLog.startedAt}
        onStop={() => toggleTimer(runningTask.id)}
      />
    </div>
  )
}
