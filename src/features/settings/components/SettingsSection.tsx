import type { ReactNode } from "react"

type SettingsSectionProps = {
  title: string
  children: ReactNode
}

export function SettingsSection({ title, children }: SettingsSectionProps) {
  return (
    <section className="flex w-full flex-col gap-3.5 rounded-[10px] border border-border bg-card px-5 py-4 shadow-[0px_2px_6px_0px_rgba(61,74,92,0.08)] md:px-6 md:py-4.5">
      <h2 className="hidden text-[15px] font-medium text-foreground md:block">{title}</h2>
      <div className="hidden h-px w-full bg-border md:block" />
      <div className="flex flex-col gap-4 md:gap-5">{children}</div>
    </section>
  )
}
