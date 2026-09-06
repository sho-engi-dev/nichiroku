import type { ReactNode } from "react"

type SettingsRowProps = {
  label: string
  description: ReactNode
  children: ReactNode
}

export function SettingsRow({ label, description, children }: SettingsRowProps) {
  return (
    <div className="flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-2.5">
      <div className="flex min-w-[180px] flex-1 flex-col gap-1">
        <p className="text-sm text-foreground">{label}</p>
        <p className="text-[13px] text-muted-foreground">{description}</p>
      </div>
      <div className="flex min-w-0 max-w-full flex-wrap items-center justify-end gap-3">{children}</div>
    </div>
  )
}
