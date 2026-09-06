import { ArcElement, Chart as ChartJS, Tooltip } from "chart.js"
import { Doughnut } from "react-chartjs-2"

import { useChartPalette } from "@/features/analytics/hooks/useChartPalette"

ChartJS.register(ArcElement, Tooltip)

type CompletionChartProps = {
  completionRate: number
  completedCount: number
  totalCount: number
  diffLabel: string
}

export function CompletionChart({
  completionRate,
  completedCount,
  totalCount,
  diffLabel,
}: CompletionChartProps) {
  const palette = useChartPalette()
  const data = {
    datasets: [
      {
        data: [completionRate, Math.max(100 - completionRate, 0)],
        backgroundColor: [palette.series[0], palette.track],
        borderWidth: 0,
      },
    ],
  }

  const options = {
    cutout: "72%",
    plugins: {
      tooltip: { enabled: false },
      legend: { display: false },
    },
  }

  return (
    <div className="flex w-full flex-col gap-3.5 rounded-[10px] border border-border bg-card px-4.5 py-4 shadow-[0px_2px_6px_0px_rgba(61,74,92,0.08)]">
      <p className="text-sm text-muted-foreground">タスク完了率</p>
      <div className="flex items-center justify-between gap-4 md:flex-col md:justify-center">
        <div className="relative size-[110px] shrink-0 md:size-[150px]">
          <Doughnut data={data} options={options} />
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span className="font-mono text-xl font-medium text-heading md:text-2xl">{completionRate}%</span>
          </div>
        </div>
        <div className="flex min-w-0 flex-col items-end gap-1 md:items-center">
          <p className="text-base font-medium text-foreground md:hidden">完了 {completedCount}件</p>
          <p className="text-[13px] text-muted-foreground">
            <span className="md:hidden">全 {totalCount}件（{diffLabel}）</span>
            <span className="hidden md:inline">
              完了 {completedCount}件 ／ 全 {totalCount}件（{diffLabel}）
            </span>
          </p>
        </div>
      </div>
    </div>
  )
}
