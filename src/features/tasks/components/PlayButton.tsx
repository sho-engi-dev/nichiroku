import { Play, Square } from "lucide-react"

import { cn } from "@/lib/utils"

type PlayButtonProps = {
  isRunning: boolean
  onClick: () => void
  size?: number
  className?: string
}

export function PlayButton({ isRunning, onClick, size = 26, className }: PlayButtonProps) {
  return (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation()
        onClick()
      }}
      aria-label={isRunning ? "計測を停止" : "計測を開始"}
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full transition-colors",
        isRunning
          ? "bg-primary text-card"
          : "border-[1.2px] border-primary-light bg-card text-primary hover:bg-accent-soft",
        className,
      )}
      style={{ width: size, height: size }}
    >
      {isRunning ? (
        <Square className="size-2.5" fill="currentColor" strokeWidth={0} />
      ) : (
        <Play className="size-2.5 translate-x-0.5" fill="currentColor" strokeWidth={0} />
      )}
    </button>
  )
}
