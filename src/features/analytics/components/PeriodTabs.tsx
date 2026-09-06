import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { AnalyticsPeriod } from "@/features/analytics/lib/range"

type PeriodTabsProps = {
  value: AnalyticsPeriod
  onChange: (period: AnalyticsPeriod) => void
}

export function PeriodTabs({ value, onChange }: PeriodTabsProps) {
  return (
    <Tabs value={value} onValueChange={(v) => onChange(v as AnalyticsPeriod)}>
      <TabsList className="h-auto gap-0.5 rounded-lg border border-input bg-card p-1 shadow-[0px_2px_6px_0px_rgba(61,74,92,0.08)]">
        <TabsTrigger
          value="week"
          className="rounded-md px-3.5 py-1.5 text-[13px] data-[state=active]:bg-accent-soft data-[state=active]:text-primary-deep data-[state=active]:shadow-none"
        >
          今週
        </TabsTrigger>
        <TabsTrigger
          value="month"
          className="rounded-md px-3.5 py-1.5 text-[13px] data-[state=active]:bg-accent-soft data-[state=active]:text-primary-deep data-[state=active]:shadow-none"
        >
          今月
        </TabsTrigger>
        {/* 期間指定はPC/タブレットのみ（Figma SP frameには存在しない） */}
        <TabsTrigger
          value="custom"
          className="hidden rounded-md px-3.5 py-1.5 text-[13px] data-[state=active]:bg-accent-soft data-[state=active]:text-primary-deep data-[state=active]:shadow-none md:inline-flex"
        >
          期間指定
        </TabsTrigger>
      </TabsList>
    </Tabs>
  )
}
