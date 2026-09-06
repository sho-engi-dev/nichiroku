import { Link, NavLink } from "react-router-dom"

import { NAV_ITEMS } from "@/components/layout/nav-items"
import { cn } from "@/lib/utils"

type SidebarProps = {
  displayName: string
}

export function Sidebar({ displayName }: SidebarProps) {
  const initial = displayName.slice(0, 1)

  return (
    <aside className="hidden h-screen w-[220px] shrink-0 flex-col border-r border-input bg-surface-muted pt-7 pb-6 lg:flex">
      <div className="flex flex-col gap-0.5 px-6 pb-6">
        <p className="font-serif text-[23px] tracking-[3px] text-primary-deep">
          日録
        </p>
        <p className="font-mono text-[11px] tracking-[1.5px] text-muted-foreground-soft">
          NICHIROKU
        </p>
      </div>

      <nav className="flex flex-col">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === "/"}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3.5 py-[13px] pr-6",
                isActive && "bg-background",
              )
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className={cn("h-5 w-[3px] shrink-0", isActive && "bg-primary")}
                />
                <span
                  className={cn(
                    "text-[15px]",
                    isActive
                      ? "font-medium text-primary-deep"
                      : "text-muted-foreground",
                  )}
                >
                  {item.label}
                </span>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="flex-1" />
      <div className="h-px w-full bg-input" />
      <Link
        to="/settings?view=account"
        className="flex items-center gap-2.5 px-6 pt-3.5 hover:opacity-80"
      >
        <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-light">
          <span className="text-[13px] font-medium text-primary-deep">
            {initial}
          </span>
        </div>
        <div className="flex min-w-0 flex-col gap-px">
          <p className="truncate text-sm font-medium text-foreground">
            {displayName}
          </p>
          <p className="text-xs text-muted-foreground-soft">ログイン中</p>
        </div>
      </Link>
    </aside>
  )
}
