import dayjs from "dayjs"
import {
  deleteDoc,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  setDoc,
  updateDoc,
} from "firebase/firestore"
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react"
import { toast } from "sonner"

import {
  areDoneSnapshotsEqual,
  buildDoneSnapshots,
  mergeDoneSnapshots,
} from "@/features/reports/lib/doneSnapshots"
import {
  reportFromFirestore,
  reportToCreatePayload,
  reportToUpdatePayload,
} from "@/features/reports/lib/reportConverter"
import { initialReportTexts } from "@/features/reports/lib/templateSections"
import { useSettings } from "@/features/settings/hooks/useSettings"
import { useTasks } from "@/features/tasks/hooks/useTasks"
import { useAuth } from "@/hooks/useAuth"
import { db } from "@/lib/firebase"
import { reportDoc, reportsCollection } from "@/lib/firestore"
import type { Report } from "@/types"

type ReportsContextValue = {
  data: Report[]
  isLoading: boolean
  error: string | null
  retry: () => void
  /** 保存済みの日報、なければ完了タスクを引き込んだ新しい下書き（未保存）を返す */
  getReport: (dateStr: string) => Report
  hasReport: (dateStr: string) => boolean
  /** その日の日報がまだ無ければ下書きとして保存する */
  ensureReport: (dateStr: string) => void
  updateReport: (dateStr: string, patch: Partial<Report>) => void
  toggleDoneIncluded: (dateStr: string, taskId: string) => void
  /** 提出＝この時点の内容をスナップショットとして確定する */
  submitReport: (dateStr: string, patch?: Partial<Report>) => void
  deleteReport: (dateStr: string) => void
  restoreReport: (report: Report) => void
}

const ReportsContext = createContext<ReportsContextValue | null>(null)

export function ReportsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const { data: tasks, isLoading: tasksLoading, error: tasksError } = useTasks()
  const { settings } = useSettings()
  const { template } = settings
  const [data, setData] = useState<Report[]>([])
  // 「どのユーザーの日報を読み終えたか」で判定する（ログイン直後の一瞬に空データで
  // 下書きを作ってしまい、提出済みの日報を上書きする事故を防ぐ）
  const [loadedUid, setLoadedUid] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const creatingRef = useRef(new Set<string>())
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
    const reportsQuery = query(reportsCollection(uid), orderBy("date", "desc"))
    const unsubscribe = onSnapshot(
      reportsQuery,
      (snapshot) => {
        setData(snapshot.docs.map((docSnap) => reportFromFirestore(docSnap.id, docSnap.data())))
        setLoadedUid(uid)
      },
      () => {
        setError("日報を読み込めませんでした。")
      },
    )
    return unsubscribe
  }, [user, attempt])

  const retry = useCallback(() => setAttempt((a) => a + 1), [])

  useEffect(() => {
    if (error) toast.error(error)
  }, [error])

  const buildFreshDraft = useCallback(
    (dateStr: string): Report => {
      const now = new Date()
      return {
        id: dateStr,
        date: dayjs(dateStr).startOf("day").toDate(),
        status: "draft",
        done: buildDoneSnapshots(tasks, dateStr),
        doneNote: "",
        // テンプレートの初期テキストは、新しく作る日報にだけ入る
        ...initialReportTexts(template),
        submittedAt: null,
        createdAt: now,
        updatedAt: now,
      }
    },
    [tasks, template],
  )

  // draft の日報は、完了タスクの増減に追従して done[] を同期する（チェックOFFの included は維持）。
  // タスクの購読が終わるまでは同期しない（空配列で上書きしないため）。
  // 書き込んだ内容は購読で戻ってきたときに計算結果と一致するので、ループにはならない。
  const canSyncDrafts = user !== null && !isLoading && !tasksLoading && tasksError === null
  useEffect(() => {
    if (!user || !canSyncDrafts) return
    for (const report of data) {
      if (report.status !== "draft") continue
      const merged = mergeDoneSnapshots(report.done, buildDoneSnapshots(tasks, report.id))
      if (areDoneSnapshotsEqual(report.done, merged)) continue
      updateDoc(reportDoc(String(user.userId), report.id), reportToUpdatePayload({ done: merged })).catch(() => {
        toast.error("日報の完了タスクを同期できませんでした。")
      })
    }
  }, [user, canSyncDrafts, data, tasks])

  const hasReport = useCallback((dateStr: string) => data.some((r) => r.id === dateStr), [data])

  const getReport = useCallback(
    (dateStr: string): Report => data.find((r) => r.id === dateStr) ?? buildFreshDraft(dateStr),
    [data, buildFreshDraft],
  )

  // 「無ければ作る」はトランザクションで行い、すでにある日報（特に提出済み）を決して上書きしない
  const ensureReport = useCallback(
    (dateStr: string) => {
      if (!user || isLoading) return
      if (hasReport(dateStr) || creatingRef.current.has(dateStr)) return
      creatingRef.current.add(dateStr)
      const ref = reportDoc(String(user.userId), dateStr)
      const payload = reportToCreatePayload(buildFreshDraft(dateStr))
      runTransaction(db, async (transaction) => {
        const snapshot = await transaction.get(ref)
        if (!snapshot.exists()) transaction.set(ref, payload)
      })
        .catch(() => {
          toast.error("日報を作成できませんでした。")
        })
        .finally(() => {
          creatingRef.current.delete(dateStr)
        })
    },
    [user, isLoading, hasReport, buildFreshDraft],
  )

  // 保存済みなら部分更新、未保存なら下書きごと作成する（存在確認と書き込みを同じトランザクションで）
  const writeReport = useCallback(
    (dateStr: string, patch: Partial<Report>) => {
      if (!user || isLoading) return
      const ref = reportDoc(String(user.userId), dateStr)
      const write = hasReport(dateStr)
        ? updateDoc(ref, reportToUpdatePayload(patch))
        : runTransaction(db, async (transaction) => {
            const snapshot = await transaction.get(ref)
            if (snapshot.exists()) {
              transaction.update(ref, reportToUpdatePayload(patch))
            } else {
              transaction.set(ref, reportToCreatePayload({ ...buildFreshDraft(dateStr), ...patch }))
            }
          })
      write.catch(() => {
        toast.error("日報を保存できませんでした。")
      })
    },
    [user, isLoading, hasReport, buildFreshDraft],
  )

  const updateReport = useCallback(
    (dateStr: string, patch: Partial<Report>) => writeReport(dateStr, patch),
    [writeReport],
  )

  const toggleDoneIncluded = useCallback(
    (dateStr: string, taskId: string) => {
      const report = getReport(dateStr)
      if (report.status === "submitted") return
      writeReport(dateStr, {
        done: report.done.map((snap) =>
          snap.taskId === taskId ? { ...snap, included: !snap.included } : snap,
        ),
      })
    },
    [getReport, writeReport],
  )

  const submitReport = useCallback(
    (dateStr: string, patch: Partial<Report> = {}) => {
      const now = new Date()
      writeReport(dateStr, { ...patch, status: "submitted", submittedAt: now })
    },
    [writeReport],
  )

  const deleteReport = useCallback(
    (dateStr: string) => {
      if (!user) return
      deleteDoc(reportDoc(String(user.userId), dateStr)).catch(() => {
        toast.error("日報を削除できませんでした。")
      })
    },
    [user],
  )

  const restoreReport = useCallback(
    (report: Report) => {
      if (!user) return
      setDoc(reportDoc(String(user.userId), report.id), reportToCreatePayload(report)).catch(() => {
        toast.error("日報を元に戻せませんでした。")
      })
    },
    [user],
  )

  const value: ReportsContextValue = {
    data,
    isLoading,
    error,
    retry,
    getReport,
    hasReport,
    ensureReport,
    updateReport,
    toggleDoneIncluded,
    submitReport,
    deleteReport,
    restoreReport,
  }

  return <ReportsContext.Provider value={value}>{children}</ReportsContext.Provider>
}

export function useReports(): ReportsContextValue {
  const context = useContext(ReportsContext)
  if (!context) {
    throw new Error("useReports must be used within a ReportsProvider")
  }
  return context
}
