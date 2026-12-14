import dayjs from "dayjs"
import {
  addDoc,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  writeBatch,
} from "firebase/firestore"
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react"
import { toast } from "sonner"

import { nextOccurrenceDate } from "@/features/tasks/lib/recurrence"
import {
  taskFromFirestore,
  taskToCreatePayload,
  taskToFirestore,
  taskToUpdatePayload,
  type NewTaskInput,
} from "@/features/tasks/lib/taskConverter"
import { db } from "@/lib/firebase"
import { taskDoc, tasksCollection } from "@/lib/firestore"
import { useAuth } from "@/hooks/useAuth"
import type { RecurrenceRule, Task } from "@/types"

export type { NewTaskInput }

type TasksContextValue = {
  data: Task[]
  isLoading: boolean
  error: string | null
  retry: () => void
  addTask: (input: NewTaskInput) => void
  updateTask: (id: string, patch: Partial<Task>) => void
  removeTask: (id: string) => void
  /** 削除の取り消し（同じIDで書き戻す） */
  restoreTask: (task: Task) => void
  toggleDone: (id: string) => void
  toggleTimer: (id: string) => void
  /** タグ削除時に、そのタグを全タスクから外す */
  detachTag: (tagId: string) => void
}

const TasksContext = createContext<TasksContextValue | null>(null)

const hasRunningLog = (task: Task) => task.timerLogs.some((log) => log.endedAt === null)

// 繰り返しタスクを完了したら、同じ内容で次回分（未着手）を作る
function buildNextOccurrence(task: Task, rule: RecurrenceRule, now: Date): NewTaskInput {
  return {
    title: task.title,
    description: task.description,
    dueDate: nextOccurrenceDate(rule, task.dueDate, now),
    priority: task.priority,
    tags: task.tags,
    subtasks: task.subtasks.map((subtask) => ({ ...subtask, done: false })),
    recurrence: rule,
  }
}

export function TasksProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [data, setData] = useState<Task[]>([])
  // 「どのユーザーのデータを読み終えたか」で判定する。ログイン直後に古い isLoading=false が
  // 一瞬見えて、空データのまま画面が書き込みに走るのを防ぐ
  const [loadedUid, setLoadedUid] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const isLoading = user !== null && loadedUid !== String(user.userId) && error === null

  useEffect(() => {
    if (!user) {
      setData([])
      setLoadedUid(null)
      setError(null)
      return
    }

    setError(null)
    const uid = String(user.userId)
    const tasksQuery = query(tasksCollection(uid), orderBy("createdAt", "desc"))
    const unsubscribe = onSnapshot(
      tasksQuery,
      (snapshot) => {
        setData(snapshot.docs.map((docSnap) => taskFromFirestore(docSnap.id, docSnap.data())))
        setLoadedUid(uid)
      },
      () => {
        setError("タスクを読み込めませんでした。")
      },
    )
    return unsubscribe
  }, [user, attempt])

  const retry = useCallback(() => setAttempt((a) => a + 1), [])

  useEffect(() => {
    if (error) toast.error(error)
  }, [error])

  const addTask = useCallback(
    (input: NewTaskInput) => {
      if (!user) return
      addDoc(tasksCollection(String(user.userId)), taskToCreatePayload(input)).catch(() => {
        toast.error("タスクを追加できませんでした。")
      })
    },
    [user],
  )

  // 次回分がすでにある（完了→解除→完了 など）ときは二重に作らない
  const hasNextOccurrence = useCallback(
    (task: Task, rule: RecurrenceRule, nextDueDate: Date) =>
      data.some(
        (other) =>
          other.id !== task.id &&
          other.status !== "done" &&
          other.title === task.title &&
          other.recurrence?.frequency === rule.frequency &&
          other.dueDate !== null &&
          dayjs(other.dueDate).isSame(nextDueDate, "day"),
      ),
    [data],
  )

  // タスクの更新。未完了→完了に変わる繰り返しタスクなら、同じバッチで次回分も作る
  const writeTaskPatch = useCallback(
    (target: Task, patch: Partial<Task>) => {
      if (!user) return
      const now = new Date()
      const batch = writeBatch(db)
      batch.update(taskDoc(String(user.userId), target.id), taskToUpdatePayload(patch))

      const becomesDone = patch.status === "done" && target.status !== "done"
      const rule = patch.recurrence === undefined ? target.recurrence : patch.recurrence
      let createdNextDueDate: Date | null = null
      if (becomesDone && rule) {
        const merged: Task = { ...target, ...patch }
        const next = buildNextOccurrence(merged, rule, now)
        if (next.dueDate && !hasNextOccurrence(merged, rule, next.dueDate)) {
          batch.set(doc(tasksCollection(String(user.userId))), taskToCreatePayload(next))
          createdNextDueDate = next.dueDate
        }
      }

      batch
        .commit()
        .then(() => {
          if (createdNextDueDate) {
            toast(`「${target.title}」の次回分（${dayjs(createdNextDueDate).format("M/D")}）を作りました`)
          }
        })
        .catch(() => {
          toast.error("タスクを更新できませんでした。")
        })
    },
    [user, hasNextOccurrence],
  )

  const updateTask = useCallback(
    (id: string, patch: Partial<Task>) => {
      if (!user) return
      const target = data.find((task) => task.id === id)
      if (target) {
        writeTaskPatch(target, patch)
        return
      }
      updateDoc(taskDoc(String(user.userId), id), taskToUpdatePayload(patch)).catch(() => {
        toast.error("タスクを更新できませんでした。")
      })
    },
    [user, data, writeTaskPatch],
  )

  const removeTask = useCallback(
    (id: string) => {
      if (!user) return
      deleteDoc(taskDoc(String(user.userId), id)).catch(() => {
        toast.error("タスクを削除できませんでした。")
      })
    },
    [user],
  )

  const restoreTask = useCallback(
    (task: Task) => {
      if (!user) return
      setDoc(taskDoc(String(user.userId), task.id), taskToFirestore(task)).catch(() => {
        toast.error("タスクを元に戻せませんでした。")
      })
    },
    [user],
  )

  const toggleDone = useCallback(
    (id: string) => {
      const target = data.find((task) => task.id === id)
      if (!target) return
      const isDone = target.status === "done"
      writeTaskPatch(target, {
        status: isDone ? "todo" : "done",
        completedAt: isDone ? null : new Date(),
      })
    },
    [data, writeTaskPatch],
  )

  // 同時に計測できるタスクは1件のみ。別タスクを開始すると他は自動停止する。
  const toggleTimer = useCallback(
    (id: string) => {
      if (!user) return
      const now = new Date()
      const target = data.find((task) => task.id === id)
      if (!target) return

      const stopLogs = (logs: Task["timerLogs"]): Task["timerLogs"] =>
        logs.map((log) =>
          log.endedAt === null
            ? { ...log, endedAt: now, durationMs: now.getTime() - log.startedAt.getTime() }
            : log,
        )

      const batch = writeBatch(db)

      if (hasRunningLog(target)) {
        batch.update(
          taskDoc(String(user.userId), id),
          taskToUpdatePayload({ timerLogs: stopLogs(target.timerLogs) }),
        )
      } else {
        const runningTask = data.find((task) => task.id !== id && hasRunningLog(task))
        if (runningTask) {
          batch.update(
            taskDoc(String(user.userId), runningTask.id),
            taskToUpdatePayload({ timerLogs: stopLogs(runningTask.timerLogs) }),
          )
        }
        batch.update(
          taskDoc(String(user.userId), id),
          taskToUpdatePayload({
            timerLogs: [...target.timerLogs, { startedAt: now, endedAt: null, durationMs: null }],
          }),
        )
      }

      batch.commit().catch(() => {
        toast.error("タイマーを更新できませんでした。")
      })
    },
    [user, data],
  )

  const detachTag = useCallback(
    (tagId: string) => {
      if (!user) return
      const affected = data.filter((task) => task.tags.includes(tagId))
      if (affected.length === 0) return
      const batch = writeBatch(db)
      for (const task of affected) {
        batch.update(
          taskDoc(String(user.userId), task.id),
          taskToUpdatePayload({ tags: task.tags.filter((id) => id !== tagId) }),
        )
      }
      batch.commit().catch(() => {
        toast.error("タスクからタグを外せませんでした。")
      })
    },
    [user, data],
  )

  const value: TasksContextValue = {
    data,
    isLoading,
    error,
    retry,
    addTask,
    updateTask,
    removeTask,
    restoreTask,
    toggleDone,
    toggleTimer,
    detachTag,
  }

  return <TasksContext.Provider value={value}>{children}</TasksContext.Provider>
}

export function useTasks(): TasksContextValue {
  const context = useContext(TasksContext)
  if (!context) {
    throw new Error("useTasks must be used within a TasksProvider")
  }
  return context
}
