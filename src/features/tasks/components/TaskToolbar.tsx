import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { TASK_FILTERS, TASK_SORTS, type TaskFilter, type TaskSort } from "@/features/tasks/lib/taskFilters"

type TaskToolbarProps = {
  filter: TaskFilter
  sort: TaskSort
  onFilterChange: (filter: TaskFilter) => void
  onSortChange: (sort: TaskSort) => void
}

// フィルタタブ（すべて／今日／今後／習慣／完了）と並び替え（期限順／作成順）
export function TaskToolbar({ filter, sort, onFilterChange, onSortChange }: TaskToolbarProps) {
  return (
    <div className="flex w-full flex-wrap items-center justify-between gap-2">
      <Tabs value={filter} onValueChange={(value) => onFilterChange(value as TaskFilter)}>
        <TabsList className="h-auto gap-0.5 rounded-lg border border-border bg-card p-[3px]">
          {TASK_FILTERS.map((item) => (
            <TabsTrigger
              key={item.key}
              value={item.key}
              className="rounded-md px-[11px] py-[5px] text-[11px] data-[state=active]:bg-accent-soft data-[state=active]:text-primary-deep data-[state=active]:shadow-none md:px-3.5 md:text-[13px]"
            >
              {item.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      <Select value={sort} onValueChange={(value) => onSortChange(value as TaskSort)}>
        <SelectTrigger
          aria-label="並び替え"
          className="h-8 w-[104px] rounded-md border-input bg-card px-2.5 text-[12px] md:h-9 md:w-[120px] md:text-[13px]"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {TASK_SORTS.map((item) => (
            <SelectItem key={item.key} value={item.key}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
