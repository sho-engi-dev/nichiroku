import { NavLink } from "react-router-dom"

import { NAV_ITEMS } from "@/components/layout/nav-items"
import { cn } from "@/lib/utils"

export function BottomTabBar() {
  return (
    <nav className="flex h-16 shrink-0 border-t border-input bg-card pb-[env(safe-area-inset-bottom)] lg:hidden">
      {NAV_ITEMS.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.to === "/"}
          className="flex flex-1 flex-col items-center justify-center gap-[7px]"
        >
          {({ isActive }) => (
            <>
              <span
                className={cn("h-[3px] w-[22px] rounded-full", isActive && "bg-primary")}
              />
              <span
                className={cn(
                  "text-[11px]",
                  isActive ? "font-medium text-primary-deep" : "text-muted-foreground",
                )}
              >
                {item.mobileLabel}
              </span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  )
}
