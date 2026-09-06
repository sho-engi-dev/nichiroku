import { ChevronRight } from "lucide-react"

type SettingsNavRowProps = {
  label: string
  description?: string
  onClick: () => void
}

export function SettingsNavRow({ label, description, onClick }: SettingsNavRowProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center justify-between gap-3 py-3.5 text-left"
    >
      <div className="flex min-w-0 flex-col gap-1">
        <p className="text-sm text-foreground">{label}</p>
        {description && (
          <p className="truncate text-[13px] text-muted-foreground">{description}</p>
        )}
      </div>
      <ChevronRight className="size-4 shrink-0 text-muted-foreground-soft" />
    </button>
  )
}
