import type { ReactNode } from "react"

type AuthShellProps = {
  children: ReactNode
}

export function AuthShell({ children }: AuthShellProps) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <div className="flex flex-1 flex-col items-center justify-center gap-10 px-6 py-12 lg:gap-16">
        <div className="flex flex-col items-center gap-2 text-center">
          <p className="font-serif text-[34px] tracking-[6px] text-primary-deep lg:text-[44px] lg:tracking-[10px]">
            日録
          </p>
          <p className="font-mono text-[10px] tracking-[3px] text-muted-foreground-soft lg:text-[11px]">
            NICHIROKU
          </p>
          <p className="text-[12px] tracking-[1px] text-muted-foreground lg:text-[14px]">
            タスクと日報を、ひとつのノートに。
          </p>
        </div>

        <div className="w-full max-w-[440px] px-7 lg:rounded-[14px] lg:border lg:border-border lg:bg-card lg:px-11 lg:py-9 lg:shadow-[var(--shadow-card)]">
          {children}
        </div>
      </div>

      <p className="pb-6 text-center text-[10px] text-muted-foreground-soft lg:text-[12px]">
        © 2026 日録
      </p>
    </div>
  )
}
