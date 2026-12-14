import dayjs from "dayjs"
import { Timestamp, writeBatch, type WriteBatch } from "firebase/firestore"
import { useCallback, useState } from "react"
import { toast } from "sonner"

import { useReports } from "@/features/reports/hooks/useReports"
import { reportToCreatePayload } from "@/features/reports/lib/reportConverter"
import { parseImportJson, type ImportPayload } from "@/features/settings/lib/importSchema"
import { useTags } from "@/features/tasks/hooks/useTags"
import { useTasks } from "@/features/tasks/hooks/useTasks"
import { taskToFirestore } from "@/features/tasks/lib/taskConverter"
import { useAuth } from "@/hooks/useAuth"
import { db } from "@/lib/firebase"
import { reportDoc, tagDoc, taskDoc } from "@/lib/firestore"

// Firestore の1バッチ上限（500）より少し余裕を持たせる
const BATCH_LIMIT = 450

async function commitInBatches(writes: ((batch: WriteBatch) => void)[]) {
  for (let start = 0; start < writes.length; start += BATCH_LIMIT) {
    const batch = writeBatch(db)
    for (const write of writes.slice(start, start + BATCH_LIMIT)) write(batch)
    await batch.commit()
  }
}

function pickJsonFile(): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement("input")
    input.type = "file"
    input.accept = "application/json,.json"
    input.onchange = () => resolve(input.files?.[0] ?? null)
    input.oncancel = () => resolve(null)
    input.click()
  })
}

export function useDataExport() {
  const { user } = useAuth()
  const { data: tasks } = useTasks()
  const { data: reports } = useReports()
  const { data: tags } = useTags()
  const [pendingImport, setPendingImport] = useState<ImportPayload | null>(null)
  const [isImporting, setIsImporting] = useState(false)

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      tasks,
      reports,
      tags,
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = `nichiroku_${dayjs().format("YYYYMMDD")}.json`
    link.click()
    URL.revokeObjectURL(url)
    toast("エクスポートしました")
  }

  // ファイルを選んで検証まで行い、確認ダイアログ用に保持する（書き込みは confirmImport）
  const handleImport = async () => {
    const file = await pickJsonFile()
    if (!file) return
    const result = parseImportJson(await file.text())
    if (!result.ok) {
      toast.error(result.message)
      return
    }
    const { payload } = result
    if (payload.tasks.length + payload.reports.length + payload.tags.length === 0) {
      toast("取り込めるデータがありませんでした")
      return
    }
    setPendingImport(payload)
  }

  const cancelImport = useCallback(() => setPendingImport(null), [])

  // 同じIDのデータは上書き（バックアップからの復元として振る舞う）
  const confirmImport = async () => {
    if (!user || !pendingImport) return
    const uid = String(user.userId)
    const base = Date.now()
    const writes: ((batch: WriteBatch) => void)[] = [
      ...pendingImport.tags.map(
        (tag, index) => (batch: WriteBatch) =>
          batch.set(tagDoc(uid, tag.id), {
            name: tag.name,
            color: tag.color,
            createdAt: Timestamp.fromMillis(base + index),
          }),
      ),
      ...pendingImport.tasks.map(
        (task) => (batch: WriteBatch) => batch.set(taskDoc(uid, task.id), taskToFirestore(task)),
      ),
      ...pendingImport.reports.map(
        (report) => (batch: WriteBatch) =>
          batch.set(reportDoc(uid, report.id), reportToCreatePayload(report)),
      ),
    ]

    setIsImporting(true)
    try {
      await commitInBatches(writes)
      toast.success(
        `取り込みました（タスク${pendingImport.tasks.length}件・日報${pendingImport.reports.length}件・タグ${pendingImport.tags.length}件）`,
      )
      setPendingImport(null)
    } catch {
      toast.error("取り込みに失敗しました。通信状態を確認して、もう一度お試しください。")
    } finally {
      setIsImporting(false)
    }
  }

  return { handleExport, handleImport, pendingImport, confirmImport, cancelImport, isImporting }
}
