import { X } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

type TagChipProps = {
  label: string
  className?: string
  onRemove?: () => void
}

export function TagChip({ label, className, onRemove }: TagChipProps) {
  return (
    <Badge
      variant="secondary"
      className={cn(
        "h-auto shrink-0 gap-1 rounded-full bg-accent-soft px-[10px] py-[3px] text-[11px] leading-none text-primary-deep hover:bg-accent-soft",
        className,
      )}
    >
      {label}
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`${label} を削除`}
          className="flex size-3.5 shrink-0 items-center justify-center rounded-full text-primary-deep/70 hover:text-primary-deep"
        >
          <X className="size-3" />
        </button>
      )}
    </Badge>
  )
}
