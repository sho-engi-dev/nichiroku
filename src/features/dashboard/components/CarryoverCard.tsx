import type { Report } from "@/types"

export function CarryoverCard({ yesterdayReport }: { yesterdayReport: Report }) {
  const lines = yesterdayReport.tomorrow.split("\n").filter((line) => line.trim().length > 0)
  if (lines.length === 0) return null

  return (
    <div className="flex w-full flex-col gap-2.5 rounded-[10px] border border-border bg-card px-5 py-4 shadow-[0px_2px_6px_0px_rgba(61,74,92,0.08)]">
      <p className="text-[13px] text-muted-foreground">昨日から引き継いだこと</p>
      {lines.map((line, index) => (
        <p key={index} className="text-[13px] text-foreground">
          {line}
        </p>
      ))}
    </div>
  )
}
