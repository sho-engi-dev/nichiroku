import { Link } from "react-router-dom"

import { StampBadge } from "@/components/ui/stamp-badge"
import type { Report } from "@/types"

export function ReportPrompt({ report }: { report: Report }) {
  const isSubmitted = report.status === "submitted"
  const includedCount = report.done.filter((d) => d.included).length
  const hasContent = report.done.length > 0 || report.note.length > 0 || report.tomorrow.length > 0

  return (
    <div className="flex w-full flex-col gap-3 rounded-[10px] border border-border bg-card px-5 py-4.5 shadow-[0px_2px_6px_0px_rgba(61,74,92,0.08)]">
      <div className="flex items-center gap-2">
        <p className="text-base font-medium text-foreground">今日の日報</p>
        <span className="h-px flex-1 bg-border" />
        {!isSubmitted && (
          <span className="shrink-0 rounded-full bg-accent-soft px-2.5 py-0.5 text-xs text-primary-deep">
            {hasContent ? "下書きあり" : "未着手"}
          </span>
        )}
      </div>

      {isSubmitted ? (
        <div className="flex items-center gap-3">
          <StampBadge variant="submitted" size={36} rotation={4} />
          <p className="text-[13px] text-primary-deep">今日の日報は提出済みです。</p>
        </div>
      ) : (
        <>
          <p className="text-[13px] text-muted-foreground">
            {hasContent
              ? `完了した${includedCount}件と作業時間を、下書きに自動で追加済みです。夜にひとこと足すだけで提出できます。`
              : "その日にやったことは、完了タスクから自動でまとまります。"}
          </p>
          <Link
            to={`/reports/${report.id}`}
            className="flex w-full items-center justify-center rounded-[6px] bg-primary px-6 py-3 text-[15px] font-medium text-primary-foreground hover:bg-primary/90"
          >
            {hasContent ? "日報のつづきを書く" : "今日の日報を書く"}
          </Link>
        </>
      )}
    </div>
  )
}
