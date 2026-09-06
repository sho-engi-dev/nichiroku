import { useChartPalette } from "@/features/analytics/hooks/useChartPalette"
import { formatDuration } from "@/features/tasks/lib/formatters"
import type { TimeBucket } from "@/features/analytics/hooks/useAnalytics"

export function TaskTimeChart({ breakdown }: { breakdown: TimeBucket[] }) {
  const palette = useChartPalette()
  const maxMs = Math.max(...breakdown.map((t) => t.ms), 1)

  return (
    <div className="flex w-full flex-col gap-3 rounded-[10px] border border-border bg-card px-4.5 py-4 shadow-[0px_2px_6px_0px_rgba(61,74,92,0.08)]">
      <p className="text-sm text-muted-foreground">作業時間の内訳（タスク別）</p>
      {breakdown.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground-soft">
          この期間の記録はまだありません。
        </p>
      ) : (
        <div className="flex w-full flex-col gap-3">
          {breakdown.map((bucket, i) => (
            <div key={bucket.name} className="flex w-full flex-col gap-1">
              <div className="flex w-full items-center gap-2">
                <span className="min-w-0 shrink-0 max-w-[55%] truncate text-[13px] text-foreground">
                  {bucket.name}
                </span>
                <span className="h-px flex-1 bg-border" />
                <span className="shrink-0 font-mono text-xs text-muted-foreground">
                  {formatDuration(bucket.ms)}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-[3px] bg-accent-soft">
                <div
                  className="h-2 rounded-[3px]"
                  style={{
                    width: `${(bucket.ms / maxMs) * 100}%`,
                    backgroundColor: i === 0 ? palette.series[0] : palette.series[1],
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
