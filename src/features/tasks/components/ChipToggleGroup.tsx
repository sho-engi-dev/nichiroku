import { cn } from "@/lib/utils"

type ChipOption<T extends string> = { value: T; label: string }

type ChipToggleGroupProps<T extends string> = {
  options: ChipOption<T>[]
  value: T
  onChange: (value: T) => void
}

export function ChipToggleGroup<T extends string>({
  options,
  value,
  onChange,
}: ChipToggleGroupProps<T>) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          className={cn(
            "rounded-full px-3 py-[5px] text-[13px] transition-colors",
            value === option.value
              ? "bg-accent-soft font-medium text-primary-deep"
              : "border border-input bg-card text-muted-foreground shadow-[0px_2px_6px_0px_rgba(61,74,92,0.08)]",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
