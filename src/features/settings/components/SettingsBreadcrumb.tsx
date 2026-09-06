import { ChevronLeft } from "lucide-react"
import { Link } from "react-router-dom"

export function SettingsBreadcrumb({ current }: { current: string }) {
  return (
    <div className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
      <Link
        to="/settings"
        className="flex items-center gap-0.5 hover:text-foreground hover:underline md:hidden"
      >
        <ChevronLeft className="size-4" />
        設定
      </Link>
      <Link to="/settings" className="hidden hover:text-foreground hover:underline md:inline">
        設定
      </Link>
      <span className="hidden md:inline">／</span>
      <span className="hidden text-foreground md:inline">{current}</span>
    </div>
  )
}
