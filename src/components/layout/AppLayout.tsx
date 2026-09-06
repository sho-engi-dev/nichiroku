import { Outlet } from "react-router-dom"

import { BottomTabBar } from "@/components/layout/BottomTabBar"
import { GlobalTimerBar } from "@/components/layout/GlobalTimerBar"
import { Header } from "@/components/layout/Header"
import { Sidebar } from "@/components/layout/Sidebar"
import { getDisplayName } from "@/features/auth/lib/displayName"
import { useAuth } from "@/hooks/useAuth"
import { useGlobalShortcuts } from "@/hooks/useGlobalShortcuts"

export function AppLayout() {
  const { user } = useAuth()
  useGlobalShortcuts()
  const displayName = getDisplayName(user)

  return (
    <div className="flex h-screen w-full overflow-hidden">
      <Sidebar displayName={displayName} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header displayName={displayName} />
        <GlobalTimerBar />
        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
        <BottomTabBar />
      </div>
    </div>
  )
}
