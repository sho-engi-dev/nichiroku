import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import type { Priority } from "@/types"

const PRIORITY_META: Record<Priority, { label: string; className: string }> = {
  high: { label: "高", className: "border-stamp text-stamp" },
  medium: { label: "中", className: "border-warn text-warn" },
  low: { label: "低", className: "border-muted-foreground text-muted-foreground" },
}

export function PriorityChip({
  priority,
  className,
}: {
  priority: Priority
  className?: string
}) {
  const meta = PRIORITY_META[priority]
  return (
    <Badge
      variant="outline"
      className={cn(
        "h-auto shrink-0 rounded-[3px] border bg-transparent px-[7px] py-[2px] text-[11px] leading-none hover:bg-transparent",
        meta.className,
        className,
      )}
    >
      {meta.label}
    </Badge>
  )
}
