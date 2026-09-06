import dayjs from "dayjs"

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"

type DueDateFieldProps = {
  value: Date | null
  onChange: (value: Date | null) => void
}

function isSameDay(a: Date, b: Date) {
  return dayjs(a).isSame(dayjs(b), "day")
}

export function DueDateField({ value, onChange }: DueDateFieldProps) {
  const today = dayjs().startOf("day")
  const tomorrow = today.add(1, "day")
  const nextWeek = today.add(7, "day")

  const isToday = value !== null && isSameDay(value, today.toDate())
  const isTomorrow = value !== null && isSameDay(value, tomorrow.toDate())
  const isNextWeek = value !== null && isSameDay(value, nextWeek.toDate())
  const isNone = value === null
  const isCustom = !isToday && !isTomorrow && !isNextWeek && !isNone

  const chipClass = (active: boolean) =>
    cn(
      "rounded-full px-3 py-[5px] text-[13px] transition-colors",
      active
        ? "bg-accent-soft font-medium text-primary-deep"
        : "border border-input bg-card text-muted-foreground shadow-[0px_2px_6px_0px_rgba(61,74,92,0.08)]",
    )

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <button type="button" className={chipClass(isToday)} onClick={() => onChange(today.toDate())}>
        今日
      </button>
      <button type="button" className={chipClass(isTomorrow)} onClick={() => onChange(tomorrow.toDate())}>
        明日
      </button>
      <button type="button" className={chipClass(isNextWeek)} onClick={() => onChange(nextWeek.toDate())}>
        来週
      </button>
      <Popover>
        <PopoverTrigger asChild>
          <button type="button" className={chipClass(isCustom)}>
            {isCustom && value ? dayjs(value).format("M/D") : "日付を選ぶ"}
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-2">
          <input
            type="date"
            defaultValue={value ? dayjs(value).format("YYYY-MM-DD") : undefined}
            onChange={(event) => {
              if (event.target.value) onChange(dayjs(event.target.value).toDate())
            }}
            className="rounded-md border border-input bg-card px-2 py-1.5 text-sm text-foreground outline-none"
          />
        </PopoverContent>
      </Popover>
      <button type="button" className={chipClass(isNone)} onClick={() => onChange(null)}>
        なし
      </button>
    </div>
  )
}
