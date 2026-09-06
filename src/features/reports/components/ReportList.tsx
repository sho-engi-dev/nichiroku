import { useState } from "react"

import { EmptyState } from "@/components/ui/empty-state"
import { ReportCard } from "@/features/reports/components/ReportCard"
import type { Report } from "@/types"

const PAGE_SIZE = 6

export function ReportList({ reports }: { reports: Report[] }) {
  const [expanded, setExpanded] = useState(false)
  const sorted = [...reports].sort((a, b) => b.id.localeCompare(a.id))
  const visible = expanded ? sorted : sorted.slice(0, PAGE_SIZE)

  if (sorted.length === 0) {
    return (
      <EmptyState
        title="日報がまだありません"
        description="「今日の日報を書く」から最初の1件を書いてみましょう。"
      />
    )
  }

  return (
    <div className="flex w-full flex-col rounded-[10px] border border-border bg-card px-3 py-1 shadow-[0px_2px_6px_0px_rgba(61,74,92,0.08)] md:px-6">
      {visible.map((report) => (
        <ReportCard key={report.id} report={report} />
      ))}
      {!expanded && sorted.length > PAGE_SIZE && (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="py-3.5 text-center text-[13px] text-muted-foreground hover:text-foreground"
        >
          過去の日報をもっと見る
        </button>
      )}
    </div>
  )
}
