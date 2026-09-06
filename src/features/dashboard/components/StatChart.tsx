import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  LinearScale,
  Tooltip,
  type ChartOptions,
  type TooltipItem,
} from "chart.js"
import { Bar } from "react-chartjs-2"

import { useChartPalette } from "@/features/analytics/hooks/useChartPalette"

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip)

type StatChartProps = {
  title: string
  summary: string
  labels: string[]
  values: number[]
  formatValue?: (value: number) => string
}

export function StatChart({ title, summary, labels, values, formatValue }: StatChartProps) {
  const palette = useChartPalette()
  const data = {
    labels,
    datasets: [
      {
        data: values,
        backgroundColor: values.map((_, i) =>
          i === values.length - 1 ? palette.series[0] : palette.series[2],
        ),
        borderRadius: 3,
        maxBarThickness: 56,
      },
    ],
  }

  const options: ChartOptions<"bar"> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (ctx: TooltipItem<"bar">) => {
            const value = ctx.parsed.y ?? 0
            return formatValue ? formatValue(value) : String(value)
          },
        },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        border: { display: false },
        ticks: { color: palette.tick, font: { size: 11 } },
      },
      y: { display: false, beginAtZero: true },
    },
  }

  return (
    <div className="flex w-full flex-col gap-3 rounded-[10px] border border-border bg-card px-5 py-4 shadow-[0px_2px_6px_0px_rgba(61,74,92,0.08)]">
      <div className="flex items-center gap-2">
        <p className="text-[13px] text-muted-foreground">{title}</p>
        <span className="h-px flex-1 bg-border" />
        <p className="text-xs text-muted-foreground-soft">{summary}</p>
      </div>
      <div className="h-24 w-full">
        <Bar data={data} options={options} />
      </div>
    </div>
  )
}
