import dayjs from "dayjs"
import { useEffect } from "react"
import { useNavigate, useParams } from "react-router-dom"

import { Button } from "@/components/ui/button"
import { EmptyState } from "@/components/ui/empty-state"
import { Skeleton } from "@/components/ui/skeleton"
import { ReportEditor } from "@/features/reports/components/ReportEditor"
import { useReports } from "@/features/reports/hooks/useReports"

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

export function ReportDetailPage() {
  const navigate = useNavigate()
  const { date } = useParams<{ date: string }>()
  const { getReport, ensureReport, isLoading, error, retry } = useReports()

  const isValidDate = date !== undefined && DATE_PATTERN.test(date) && dayjs(date).isValid()
  const isFuture = isValidDate && dayjs(date).isAfter(dayjs(), "day")

  useEffect(() => {
    if (date && isValidDate && !isFuture && !isLoading && !error) ensureReport(date)
  }, [date, isValidDate, isFuture, isLoading, error, ensureReport])

  if (!date || !isValidDate) {
    return (
      <EmptyState title="日報が見つかりません" description="URLの日付形式が正しくありません。" />
    )
  }

  if (isFuture) {
    return (
      <EmptyState
        title="未来の日報はまだ書けません"
        description="その日が来たら、完了したタスクが自動で流れ込みます。"
        action={
          <Button type="button" variant="outline" onClick={() => navigate("/reports")}>
            日報一覧へ戻る
          </Button>
        }
      />
    )
  }

  if (isLoading) {
    return (
      <div className="flex w-full flex-col gap-5 px-4 py-5 md:px-9 md:py-7">
        <Skeleton className="h-7 w-40" />
        <Skeleton className="h-40 w-full rounded-lg" />
        <Skeleton className="h-64 w-full rounded-lg" />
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

  const report = getReport(date)

  return <ReportEditor key={report.id} report={report} />
}
