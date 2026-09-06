import { Search, X } from "lucide-react"
import { useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"

import { useReports } from "@/features/reports/hooks/useReports"
import { SearchResults } from "@/features/search/components/SearchResults"
import { SEARCH_MIN_LENGTH, searchAll, type SearchHit } from "@/features/search/lib/search"
import { useTasks } from "@/features/tasks/hooks/useTasks"
import { cn } from "@/lib/utils"

type SearchBoxProps = {
  className?: string
}

// ヘッダー（lg 以上）の検索。2文字以上でタスク・日報を横断検索し、候補をドロップダウンで出す
export function SearchBox({ className }: SearchBoxProps) {
  const navigate = useNavigate()
  const { data: tasks } = useTasks()
  const { data: reports } = useReports()
  const [query, setQuery] = useState("")
  const [isFocused, setIsFocused] = useState(false)

  const result = useMemo(() => searchAll(query, tasks, reports), [query, tasks, reports])
  const isActive = query.trim().length >= SEARCH_MIN_LENGTH
  const isOpen = isFocused && isActive

  const select = (hit: SearchHit) => {
    navigate(hit.to)
    setQuery("")
    setIsFocused(false)
  }

  return (
    <div className={cn("relative", className)}>
      <div className="flex h-10 w-full items-center gap-2 rounded-md border border-input bg-card px-3 focus-within:border-ring">
        <Search className="size-4 shrink-0 text-muted-foreground-soft" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              setQuery("")
              event.currentTarget.blur()
            }
            if (event.key === "Enter" && !event.nativeEvent.isComposing) {
              const first = result.tasks[0] ?? result.reports[0]
              if (first) select(first)
            }
          }}
          placeholder="タスク・日報を検索…"
          aria-label="タスク・日報を検索"
          data-search-input
          className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground-soft"
        />
        {!query && !isFocused && (
          <kbd className="hidden shrink-0 rounded border border-border px-1.5 font-mono text-[10px] text-muted-foreground-soft lg:inline">
            /
          </kbd>
        )}
        {query && (
          <button
            type="button"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => setQuery("")}
            aria-label="検索をクリア"
            className="flex size-5 shrink-0 items-center justify-center rounded-full text-muted-foreground-soft hover:text-foreground"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>
      {isOpen && (
        <div className="absolute top-full left-0 z-50 mt-1.5 w-full rounded-lg border border-border bg-popover p-1.5 shadow-md">
          <SearchResults result={result} query={query.trim()} onSelect={select} />
        </div>
      )}
      {isFocused && !isActive && query.trim().length > 0 && (
        <p className="absolute top-full left-0 mt-1.5 rounded-md bg-popover px-2.5 py-1.5 text-xs text-muted-foreground-soft shadow-md">
          2文字以上で検索します
        </p>
      )}
    </div>
  )
}
