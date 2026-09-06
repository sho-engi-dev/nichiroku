import { ArcElement, Chart as ChartJS, Tooltip } from "chart.js"
import { Doughnut } from "react-chartjs-2"

import { useChartPalette } from "@/features/analytics/hooks/useChartPalette"
import { formatDuration } from "@/features/tasks/lib/formatters"
import type { TimeBucket } from "@/features/analytics/hooks/useAnalytics"

ChartJS.register(ArcElement, Tooltip)

export function TagTimeChart({ breakdown }: { breakdown: TimeBucket[] }) {
  const palette = useChartPalette()
  const colorForIndex = (index: number) => palette.series[index % palette.series.length]
  const totalMs = breakdown.reduce((sum, t) => sum + t.ms, 0)

  const data = {
    labels: breakdown.map((t) => t.name),
    datasets: [
      {
        data: breakdown.map((t) => t.ms),
        backgroundColor: breakdown.map((_, i) => colorForIndex(i)),
        borderWidth: 0,
      },
    ],
  }

  const options = {
    cutout: "62%",
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (ctx: { label: string; parsed: number }) =>
            `${ctx.label}: ${formatDuration(ctx.parsed)}`,
        },
      },
    },
  }

  return (
    <div className="flex w-full flex-col gap-3.5 rounded-[10px] border border-border bg-card px-4.5 py-4 shadow-[0px_2px_6px_0px_rgba(61,74,92,0.08)]">
      <p className="text-sm text-muted-foreground">作業時間の配分（タグ別）</p>
      {breakdown.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground-soft">
          この期間の記録はまだありません。
        </p>
      ) : (
        <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
          <div className="size-[140px] shrink-0">
            <Doughnut data={data} options={options} />
          </div>
          <div className="flex w-full flex-col gap-2">
            {breakdown.map((bucket, i) => {
              const pct = totalMs > 0 ? Math.round((bucket.ms / totalMs) * 100) : 0
              return (
                <div key={bucket.name} className="flex w-full items-center gap-2">
                  <span
                    className="size-2.5 shrink-0 rounded-[2px]"
                    style={{ backgroundColor: colorForIndex(i) }}
                  />
                  <span className="shrink-0 text-[13px] text-foreground">
                    {bucket.name} {pct}%
                  </span>
                  <span className="h-px flex-1 bg-border" />
                  <span className="shrink-0 font-mono text-[13px] text-muted-foreground">
                    {formatDuration(bucket.ms)}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
