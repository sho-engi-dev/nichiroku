# Firestore Tasks Integration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the mock-backed `useTasks` hook with a real-time Cloud Firestore implementation, so every page that already consumes `useTasks` (Tasks kanban, Task detail, Dashboard, Analytics, Data export) automatically starts reading and writing real, per-user, cross-device-synced data — with no changes required to those consuming components.

**Architecture:** Two small pure-conversion layers (`src/lib/timestamp.ts` for `Timestamp ⇄ Date`, `src/features/tasks/lib/taskConverter.ts` for `Firestore document ⇄ Task`) sit below a rewritten `useTasks.tsx` that subscribes to `users/{uid}/tasks` via `onSnapshot` for real-time sync and performs writes with `addDoc` / `updateDoc` / `deleteDoc` / `writeBatch`. The public interface of `useTasks` (`data`, `isLoading`, `error`, `retry`, `addTask`, `updateTask`, `removeTask`, `toggleDone`, `toggleTimer`) stays byte-for-byte identical, so `TasksPage`, `TaskDetailPage`, `DashboardPage`, `useAnalytics`, `useDataExport`, and `ReportEditor` require zero changes.

**Tech Stack:** React 19, TypeScript (strict), Firebase JS SDK v12 (`firebase/firestore`), Vitest.

## Global Constraints

- `=` と `=>` の前後はスペース1つのみ。複数スペースでの縦揃えは禁止。
- `any` 型の使用禁止。型が不明な場合は `unknown` を使い、型ガードで絞り込む（Firestoreの `DocumentData` 型自体は使ってよい。これはSDKの型であり自作コードで `any` を書くことにはならない）。
- Firestoreとの通信を伴う画面は、ローディング・エラー・空状態の3つを実装する（既存ページはすでに `isLoading` / `error` / `data.length === 0` を見て実装済みなので、フックが返す型・意味を変えないこと）。
- Firestore保存は `Date` → `Timestamp`、取得時は `Timestamp` → `Date` に変換し、変換はフック（および変換ヘルパー）内で完結させる。コンポーネントには `Date` だけを渡す。
- 同時に計測できるタスクは1タスクのみ。別タスクのタイマーを開始すると、既存の実行中タイマーは自動的に停止する。
- あとから保守しやすいコードを実装すること。1ファイルが大きくなりすぎないよう分割する。

---

## File Structure

- **Create** `src/lib/timestamp.ts` — `Timestamp ⇄ Date` の純粋な変換関数（null許容版・非null版）。Firestore全体で今後も使う共通ユーティリティ。
- **Create** `src/lib/timestamp.test.ts` — 上記の単体テスト。
- **Create** `src/features/tasks/lib/taskConverter.ts` — `Task` 型とFirestoreドキュメントの相互変換（`taskFromFirestore` / `taskToCreatePayload` / `taskToUpdatePayload`）。`NewTaskInput` 型もここに定義する。
- **Create** `src/features/tasks/lib/taskConverter.test.ts` — 上記の単体テスト。
- **Modify** `src/features/tasks/hooks/useTasks.tsx` — モック実装を削除し、`onSnapshot` による購読と Firestore 書き込みに差し替える。公開インターフェース（`TasksContextValue` の形）は変更しない。

No other files change. `TaskModal.tsx` already does `import type { NewTaskInput } from "@/features/tasks/hooks/useTasks"` — `useTasks.tsx` will re-export the type from `taskConverter.ts`, so that import keeps working unmodified.

---

### Task 1: Timestamp ⇄ Date conversion helpers

**Files:**
- Create: `src/lib/timestamp.ts`
- Test: `src/lib/timestamp.test.ts`

**Interfaces:**
- Consumes: `Timestamp` from `firebase/firestore` (already an installed dependency).
- Produces: `toDate(value: Timestamp): Date`, `toDateOrNull(value: Timestamp | null | undefined): Date | null`, `toTimestamp(value: Date): Timestamp`, `toTimestampOrNull(value: Date | null | undefined): Timestamp | null`. Task 2 imports all four.

- [ ] **Step 1: Write the failing test**

Create `src/lib/timestamp.test.ts`:

```ts
import { Timestamp } from "firebase/firestore"
import { describe, expect, it } from "vitest"

import { toDate, toDateOrNull, toTimestamp, toTimestampOrNull } from "@/lib/timestamp"

describe("toDateOrNull", () => {
  it("Timestampを渡すとDateに変換する", () => {
    const timestamp = Timestamp.fromDate(new Date("2026-08-03T10:00:00.000Z"))
    const result = toDateOrNull(timestamp)
    expect(result).toBeInstanceOf(Date)
    expect(result?.toISOString()).toBe("2026-08-03T10:00:00.000Z")
  })

  it("nullを渡すとnullを返す", () => {
    expect(toDateOrNull(null)).toBeNull()
  })

  it("undefinedを渡すとnullを返す", () => {
    expect(toDateOrNull(undefined)).toBeNull()
  })
})

describe("toTimestampOrNull", () => {
  it("Dateを渡すとTimestampに変換する", () => {
    const date = new Date("2026-08-03T10:00:00.000Z")
    const result = toTimestampOrNull(date)
    expect(result).toBeInstanceOf(Timestamp)
    expect(result?.toDate().toISOString()).toBe("2026-08-03T10:00:00.000Z")
  })

  it("nullを渡すとnullを返す", () => {
    expect(toTimestampOrNull(null)).toBeNull()
  })
})

describe("toDate / toTimestamp", () => {
  it("往復変換しても値が保持される", () => {
    const date = new Date("2026-01-01T00:00:00.000Z")
    expect(toDate(toTimestamp(date)).toISOString()).toBe(date.toISOString())
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/timestamp.test.ts`
Expected: FAIL — `Cannot find package '@/lib/timestamp'` (or module not found), because `src/lib/timestamp.ts` doesn't exist yet.

- [ ] **Step 3: Write minimal implementation**

Create `src/lib/timestamp.ts`:

```ts
import { Timestamp } from "firebase/firestore"

export function toDate(value: Timestamp): Date {
  return value.toDate()
}

export function toDateOrNull(value: Timestamp | null | undefined): Date | null {
  return value ? value.toDate() : null
}

export function toTimestamp(value: Date): Timestamp {
  return Timestamp.fromDate(value)
}

export function toTimestampOrNull(value: Date | null | undefined): Timestamp | null {
  return value ? Timestamp.fromDate(value) : null
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/lib/timestamp.test.ts`
Expected: PASS (5 tests)

- [ ] **Step 5: Commit**

```bash
git add src/lib/timestamp.ts src/lib/timestamp.test.ts
git commit -m "feat: add Timestamp/Date conversion helpers"
```

---

### Task 2: Task ⇄ Firestore document converter

**Files:**
- Create: `src/features/tasks/lib/taskConverter.ts`
- Test: `src/features/tasks/lib/taskConverter.test.ts`

**Interfaces:**
- Consumes: `toDate`, `toDateOrNull`, `toTimestamp`, `toTimestampOrNull` from `@/lib/timestamp` (Task 1). `Task`, `TimerLog` from `@/types`.
- Produces: `NewTaskInput` type, `taskFromFirestore(id: string, raw: DocumentData): Task`, `taskToCreatePayload(input: NewTaskInput): DocumentData`, `taskToUpdatePayload(patch: Partial<Task>): DocumentData`. Task 3 imports all of these.

- [ ] **Step 1: Write the failing test**

Create `src/features/tasks/lib/taskConverter.test.ts`:

```ts
import { Timestamp } from "firebase/firestore"
import { describe, expect, it } from "vitest"

import {
  taskFromFirestore,
  taskToCreatePayload,
  taskToUpdatePayload,
} from "@/features/tasks/lib/taskConverter"

describe("taskFromFirestore", () => {
  it("Firestoreのドキュメントデータを Task に変換する", () => {
    const now = Timestamp.fromDate(new Date("2026-08-03T00:00:00.000Z"))
    const raw = {
      title: "資料作成",
      description: "",
      status: "todo",
      dueDate: now,
      completedAt: null,
      timerLogs: [{ startedAt: now, endedAt: null, durationMs: null }],
      priority: "high",
      tags: ["tag-work"],
      subtasks: [],
      recurrence: null,
      createdAt: now,
      updatedAt: now,
    }

    const task = taskFromFirestore("task-1", raw)

    expect(task.id).toBe("task-1")
    expect(task.title).toBe("資料作成")
    expect(task.dueDate).toEqual(new Date("2026-08-03T00:00:00.000Z"))
    expect(task.completedAt).toBeNull()
    expect(task.timerLogs).toHaveLength(1)
    expect(task.timerLogs[0].startedAt).toEqual(new Date("2026-08-03T00:00:00.000Z"))
    expect(task.timerLogs[0].endedAt).toBeNull()
    expect(task.createdAt).toEqual(new Date("2026-08-03T00:00:00.000Z"))
  })
})

describe("taskToCreatePayload", () => {
  it("タイトルのみの入力にデフォルト値を補完する", () => {
    const payload = taskToCreatePayload({ title: "新しいタスク" })

    expect(payload.title).toBe("新しいタスク")
    expect(payload.description).toBe("")
    expect(payload.status).toBe("todo")
    expect(payload.dueDate).toBeNull()
    expect(payload.completedAt).toBeNull()
    expect(payload.timerLogs).toEqual([])
    expect(payload.tags).toEqual([])
    expect(payload.subtasks).toEqual([])
    expect(payload.recurrence).toBeNull()
    expect(payload.createdAt).toBeInstanceOf(Timestamp)
    expect(payload.updatedAt).toBeInstanceOf(Timestamp)
  })

  it("指定した値を優先する", () => {
    const dueDate = new Date("2026-08-10T00:00:00.000Z")
    const payload = taskToCreatePayload({
      title: "資料作成",
      status: "in_progress",
      dueDate,
      priority: "medium",
      tags: ["tag-work"],
    })

    expect(payload.status).toBe("in_progress")
    expect((payload.dueDate as Timestamp).toDate()).toEqual(dueDate)
    expect(payload.priority).toBe("medium")
    expect(payload.tags).toEqual(["tag-work"])
  })
})

describe("taskToUpdatePayload", () => {
  it("渡したフィールドを変換し updatedAt を更新する", () => {
    const payload = taskToUpdatePayload({
      status: "done",
      completedAt: new Date("2026-08-03T09:00:00.000Z"),
    })

    expect(payload.status).toBe("done")
    expect((payload.completedAt as Timestamp).toDate()).toEqual(
      new Date("2026-08-03T09:00:00.000Z"),
    )
    expect(payload.updatedAt).toBeInstanceOf(Timestamp)
    expect(payload.id).toBeUndefined()
  })

  it("dueDateにnullを渡すとnullとして保存する", () => {
    const payload = taskToUpdatePayload({ dueDate: null })
    expect(payload.dueDate).toBeNull()
  })

  it("timerLogsを渡すとTimestampに変換する", () => {
    const startedAt = new Date("2026-08-03T09:00:00.000Z")
    const payload = taskToUpdatePayload({
      timerLogs: [{ startedAt, endedAt: null, durationMs: null }],
    })

    const timerLogs = payload.timerLogs as { startedAt: Timestamp; endedAt: Timestamp | null }[]
    expect(timerLogs[0].startedAt).toBeInstanceOf(Timestamp)
    expect(timerLogs[0].startedAt.toDate()).toEqual(startedAt)
    expect(timerLogs[0].endedAt).toBeNull()
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/features/tasks/lib/taskConverter.test.ts`
Expected: FAIL — `Cannot find package '@/features/tasks/lib/taskConverter'`.

- [ ] **Step 3: Write minimal implementation**

Create `src/features/tasks/lib/taskConverter.ts`:

```ts
import type { DocumentData } from "firebase/firestore"

import { toDate, toDateOrNull, toTimestamp, toTimestampOrNull } from "@/lib/timestamp"
import type { Task, TimerLog } from "@/types"

export type NewTaskInput = Partial<Task> & Pick<Task, "title">

function timerLogFromFirestore(raw: DocumentData): TimerLog {
  return {
    startedAt: toDate(raw.startedAt),
    endedAt: toDateOrNull(raw.endedAt),
    durationMs: raw.durationMs ?? null,
  }
}

function timerLogToFirestore(log: TimerLog): DocumentData {
  return {
    startedAt: toTimestamp(log.startedAt),
    endedAt: toTimestampOrNull(log.endedAt),
    durationMs: log.durationMs,
  }
}

export function taskFromFirestore(id: string, raw: DocumentData): Task {
  return {
    id,
    title: raw.title,
    description: raw.description,
    status: raw.status,
    dueDate: toDateOrNull(raw.dueDate),
    completedAt: toDateOrNull(raw.completedAt),
    timerLogs: (raw.timerLogs as DocumentData[]).map(timerLogFromFirestore),
    priority: raw.priority,
    tags: raw.tags,
    subtasks: raw.subtasks,
    recurrence: raw.recurrence,
    createdAt: toDate(raw.createdAt),
    updatedAt: toDate(raw.updatedAt),
  }
}

export function taskToCreatePayload(input: NewTaskInput): DocumentData {
  const now = new Date()
  return {
    title: input.title,
    description: input.description ?? "",
    status: input.status ?? "todo",
    dueDate: toTimestampOrNull(input.dueDate ?? null),
    completedAt: null,
    timerLogs: [],
    priority: input.priority ?? null,
    tags: input.tags ?? [],
    subtasks: input.subtasks ?? [],
    recurrence: input.recurrence ?? null,
    createdAt: toTimestamp(now),
    updatedAt: toTimestamp(now),
  }
}

export function taskToUpdatePayload(patch: Partial<Task>): DocumentData {
  const payload: DocumentData = { ...patch, updatedAt: toTimestamp(new Date()) }

  if ("dueDate" in patch) payload.dueDate = toTimestampOrNull(patch.dueDate ?? null)
  if ("completedAt" in patch) payload.completedAt = toTimestampOrNull(patch.completedAt ?? null)
  if (patch.timerLogs) payload.timerLogs = patch.timerLogs.map(timerLogToFirestore)

  delete payload.id
  return payload
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/features/tasks/lib/taskConverter.test.ts`
Expected: PASS (7 tests)

- [ ] **Step 5: Commit**

```bash
git add src/features/tasks/lib/taskConverter.ts src/features/tasks/lib/taskConverter.test.ts
git commit -m "feat: add Task/Firestore document converter"
```

---

### Task 3: Rewrite `useTasks` to use Firestore

**Files:**
- Modify: `src/features/tasks/hooks/useTasks.tsx` (full replacement of the file body — mock `useEffect`/`mockTasks` logic and all five mutators are removed and rebuilt against Firestore)

**Interfaces:**
- Consumes: `taskFromFirestore`, `taskToCreatePayload`, `taskToUpdatePayload`, `NewTaskInput` from `@/features/tasks/lib/taskConverter` (Task 2). `tasksCollection`, `taskDoc` from `@/lib/firestore` (already exists). `db` from `@/lib/firebase` (already exists). `useAuth` from `@/hooks/useAuth` (already exists, returns `{ user: User | null, ... }`).
- Produces: Same public shape as before — `useTasks()` returns `{ data: Task[], isLoading: boolean, error: string | null, retry: () => void, addTask: (input: NewTaskInput) => void, updateTask: (id: string, patch: Partial<Task>) => void, removeTask: (id: string) => void, toggleDone: (id: string) => void, toggleTimer: (id: string) => void }`. No downstream file changes.

- [ ] **Step 1: Replace the file**

Replace the full contents of `src/features/tasks/hooks/useTasks.tsx` with:

```tsx
import {
  addDoc,
  deleteDoc,
  onSnapshot,
  orderBy,
  query,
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

import {
  taskFromFirestore,
  taskToCreatePayload,
  taskToUpdatePayload,
  type NewTaskInput,
} from "@/features/tasks/lib/taskConverter"
import { db } from "@/lib/firebase"
import { taskDoc, tasksCollection } from "@/lib/firestore"
import { useAuth } from "@/hooks/useAuth"
import type { Task } from "@/types"

export type { NewTaskInput }

type TasksContextValue = {
  data: Task[]
  isLoading: boolean
  error: string | null
  retry: () => void
  addTask: (input: NewTaskInput) => void
  updateTask: (id: string, patch: Partial<Task>) => void
  removeTask: (id: string) => void
  toggleDone: (id: string) => void
  toggleTimer: (id: string) => void
}

const TasksContext = createContext<TasksContextValue | null>(null)

export function TasksProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [data, setData] = useState<Task[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!user) {
      setData([])
      setIsLoading(false)
      setError(null)
      return
    }

    setIsLoading(true)
    setError(null)
    const tasksQuery = query(tasksCollection(user.uid), orderBy("createdAt", "desc"))
    const unsubscribe = onSnapshot(
      tasksQuery,
      (snapshot) => {
        setData(snapshot.docs.map((docSnap) => taskFromFirestore(docSnap.id, docSnap.data())))
        setIsLoading(false)
      },
      () => {
        setError("タスクを読み込めませんでした。")
        setIsLoading(false)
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
      addDoc(tasksCollection(user.uid), taskToCreatePayload(input)).catch(() => {
        toast.error("タスクを追加できませんでした。")
      })
    },
    [user],
  )

  const updateTask = useCallback(
    (id: string, patch: Partial<Task>) => {
      if (!user) return
      updateDoc(taskDoc(user.uid, id), taskToUpdatePayload(patch)).catch(() => {
        toast.error("タスクを更新できませんでした。")
      })
    },
    [user],
  )

  const removeTask = useCallback(
    (id: string) => {
      if (!user) return
      deleteDoc(taskDoc(user.uid, id)).catch(() => {
        toast.error("タスクを削除できませんでした。")
      })
    },
    [user],
  )

  const toggleDone = useCallback(
    (id: string) => {
      if (!user) return
      const target = data.find((task) => task.id === id)
      if (!target) return
      const isDone = target.status === "done"
      updateDoc(
        taskDoc(user.uid, id),
        taskToUpdatePayload({
          status: isDone ? "todo" : "done",
          completedAt: isDone ? null : new Date(),
        }),
      ).catch(() => {
        toast.error("タスクを更新できませんでした。")
      })
    },
    [user, data],
  )

  // 同時に計測できるタスクは1件のみ。別タスクを開始すると他は自動停止する。
  const toggleTimer = useCallback(
    (id: string) => {
      if (!user) return
      const now = new Date()
      const target = data.find((task) => task.id === id)
      if (!target) return
      const targetIsRunning = target.timerLogs.some((log) => log.endedAt === null)

      const stopLogs = (logs: Task["timerLogs"]): Task["timerLogs"] =>
        logs.map((log) =>
          log.endedAt === null
            ? { ...log, endedAt: now, durationMs: now.getTime() - log.startedAt.getTime() }
            : log,
        )

      const batch = writeBatch(db)

      if (targetIsRunning) {
        batch.update(
          taskDoc(user.uid, id),
          taskToUpdatePayload({ timerLogs: stopLogs(target.timerLogs) }),
        )
      } else {
        const runningTask = data.find(
          (task) => task.id !== id && task.timerLogs.some((log) => log.endedAt === null),
        )
        if (runningTask) {
          batch.update(
            taskDoc(user.uid, runningTask.id),
            taskToUpdatePayload({ timerLogs: stopLogs(runningTask.timerLogs) }),
          )
        }
        batch.update(
          taskDoc(user.uid, id),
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

  const value: TasksContextValue = {
    data,
    isLoading,
    error,
    retry,
    addTask,
    updateTask,
    removeTask,
    toggleDone,
    toggleTimer,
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
```

- [ ] **Step 2: Type-check**

Run: `npx tsc -b`
Expected: no errors.

- [ ] **Step 3: Run the full test suite**

Run: `npx vitest run`
Expected: all existing tests still pass (the mock-era tests for `useTasks` never existed as component tests, so this just confirms Task 1/2's unit tests and `authErrors.test.ts` / `displayName.test.ts` remain green).

- [ ] **Step 4: Commit**

```bash
git add src/features/tasks/hooks/useTasks.tsx
git commit -m "feat: wire useTasks to Cloud Firestore"
```

---

### Task 4: Manual verification in the running app

Not a code change — this proves the wiring actually works end-to-end, since this project has no component-testing setup (`@testing-library/react` is not installed; only pure-function unit tests exist per project convention).

- [ ] **Step 1:** Start the dev server if it isn't already running: `npm run dev`.
- [ ] **Step 2:** Sign in as a real account (e.g. the `nichiroku-auth-check@example.com` test account created earlier in this session).
- [ ] **Step 3:** Go to `/tasks`, click "＋ 新しいタスク", fill in a title, save. Confirm the card appears in the kanban board immediately.
- [ ] **Step 4:** Open the Firebase Console → Firestore Database → Data tab, and confirm a new document now exists at `users/<uid>/tasks/<autoId>` with the fields matching what was entered, `createdAt`/`updatedAt` stored as Timestamps, `dueDate`/`completedAt` stored as `null` or Timestamp as appropriate.
- [ ] **Step 5:** Reload the browser page. Confirm the task is still there (proves it's reading from Firestore, not local-only state).
- [ ] **Step 6:** Click the task's ▶ (timer start). Confirm the running-timer bar appears on the dashboard. Start a second task's timer and confirm the first one auto-stops (both in the UI and by checking `timerLogs` in the Firestore console).
- [ ] **Step 7:** Check the task's checkbox to mark it done. Confirm `status` becomes `"done"` and `completedAt` gets set in Firestore.
- [ ] **Step 8:** Delete the task via the modal's delete button. Confirm the document disappears from the Firestore console.
- [ ] **Step 9:** Log out and log back in (or open the app in a second browser tab signed into the same account). Confirm tasks reflect the same live data — this proves the multi-device sync goal from CLAUDE.md ("複数端末で同期するため") is actually working.

If any step fails, stop and report exactly which step and what was observed — do not mark this task complete on partial success.
