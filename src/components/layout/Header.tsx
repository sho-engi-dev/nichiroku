import { Bell, Search } from "lucide-react"
import { useState } from "react"
import { Link } from "react-router-dom"

import { SearchBox } from "@/features/search/components/SearchBox"
import { SearchDialog } from "@/features/search/components/SearchDialog"

type HeaderProps = {
  displayName: string
}

export function Header({ displayName }: HeaderProps) {
  const initial = displayName.slice(0, 1)
  const [searchOpen, setSearchOpen] = useState(false)

  return (
    <header className="flex h-14 shrink-0 items-center border-b border-input bg-background px-4 lg:h-16 lg:gap-3.5 lg:px-7">
      {/* SP / タブレット: タイトル＋検索アイコン */}
      <div className="flex flex-1 items-center lg:hidden">
        <span className="size-11" aria-hidden />
        <p className="flex-1 text-center font-serif text-[19px] tracking-[3px] text-primary-deep">日録</p>
        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          aria-label="タスク・日報を検索"
          data-search-button
          className="flex size-11 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <Search className="size-5" />
        </button>
      </div>
      <SearchDialog open={searchOpen} onOpenChange={setSearchOpen} />

      {/* PC: 検索ボックス・通知・アカウント */}
      <SearchBox className="hidden lg:flex lg:w-80 lg:shrink-0 lg:flex-col" />
      <div className="hidden flex-1 lg:block" />
      <Link
        to="/settings"
        className="hidden items-center gap-1.5 rounded-md px-2 py-1 text-sm text-muted-foreground hover:bg-muted hover:text-foreground lg:flex"
      >
        <Bell className="size-4" />
        リマインド設定
      </Link>
      <Link
        to="/settings?view=account"
        className="hidden items-center gap-2.5 rounded-md py-1 pl-2 hover:bg-muted lg:flex"
      >
        <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-light">
          <span className="text-[13px] font-medium text-primary-deep">
            {initial}
          </span>
        </div>
        <span className="text-sm text-foreground">{displayName}</span>
      </Link>
    </header>
  )
}
