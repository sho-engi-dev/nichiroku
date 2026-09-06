import { cn } from "@/lib/utils"

export type StampVariant = "submitted" | "draft" | "today" | "missed" | "future"

type StampBadgeProps = {
  variant: StampVariant
  size?: number
  rotation?: number
  className?: string
}

export function StampBadge({ variant, size = 28, rotation = 0, className }: StampBadgeProps) {
  const style = { width: size, height: size }

  if (variant === "future") {
    return <span aria-hidden style={style} className={cn("inline-block shrink-0", className)} />
  }

  if (variant === "missed") {
    return (
      <span
        style={style}
        className={cn("inline-block shrink-0 rounded-full border border-input", className)}
      />
    )
  }

  if (variant === "today") {
    return (
      <span
        style={style}
        className={cn(
          "inline-flex shrink-0 items-center justify-center rounded-full border-[1.5px] border-dashed border-muted-foreground-soft text-muted-foreground-soft",
          className,
        )}
      >
        <span style={{ fontSize: size * 0.36 }}>今日</span>
      </span>
    )
  }

  if (variant === "draft") {
    return (
      <span
        style={style}
        className={cn(
          "inline-flex shrink-0 items-center justify-center rounded-full border-[1.5px] border-dashed border-muted-foreground-soft text-muted-foreground-soft",
          className,
        )}
      >
        <span style={{ fontSize: size * 0.4 }}>稿</span>
      </span>
    )
  }

  return (
    <span
      style={{ ...style, transform: `rotate(${rotation}deg)` }}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full border-[1.5px] border-stamp text-stamp",
        className,
      )}
    >
      <span style={{ fontSize: size * 0.42 }}>済</span>
    </span>
  )
}
